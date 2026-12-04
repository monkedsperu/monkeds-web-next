'use client'

import { useEffect, useState } from 'react'
import { useFormFields } from '@payloadcms/ui'
import { adicionalesDe, costear, tarifasDesdeGlobal, type Tamano } from '@/lib/costeo'

/**
 * El precio, en grande, en la barra lateral. Y en vivo.
 *
 * Antes solo se actualizaba al guardar: escribias los gramos y las horas a
 * ciegas, guardabas, mirabas, corregias, guardabas otra vez. Ahora la cifra
 * se mueve mientras escribes, que es la unica forma de tantear un precio.
 *
 * Usa la misma funcion `costear` que el hook del servidor, con las mismas
 * tarifas, asi que lo que ves aqui es lo que se va a guardar. Cuando se
 * guarde se calculara otra vez en el servidor, que es quien manda: esto es
 * una vista previa fiel, no una segunda version del calculo.
 */

const soles = (n: number) =>
  'S/ ' + n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const num = (v: unknown) => (typeof v === 'number' ? v : Number(v) || 0)

type Globales = {
  costos: Record<string, unknown>
  precios: Parameters<typeof adicionalesDe>[0]
}

export function PrecioResumen() {
  const campos = useFormFields(([fields]) => ({
    gramosResina: num(fields?.gramosResina?.value),
    horasResina: num(fields?.horasResina?.value),
    gramosFilamento: num(fields?.gramosFilamento?.value),
    horasFilamento: num(fields?.horasFilamento?.value),
    horasTrabajo: num(fields?.horasTrabajo?.value),
    tamano: (fields?.tamano?.value as Tamano) ?? 'chica',
    cantidad: num(fields?.cantidad?.value) || 1,
    extras: (fields?.extras?.value as string[]) ?? [],
    envio: fields?.envio?.value as string | undefined,
    manual: num(fields?.precioManual?.value),
  }))
  const globales = useGlobales()

  if (!globales) {
    return (
      <div className="field-type">
        <label className="field-label">Precio</label>
        <p style={{ fontSize: 13, opacity: 0.6, margin: 0 }}>Cargando tarifas…</p>
      </div>
    )
  }

  const c = costear(
    {
      gramosResina: campos.gramosResina,
      horasResina: campos.horasResina,
      gramosFilamento: campos.gramosFilamento,
      horasFilamento: campos.horasFilamento,
      horasTrabajo: campos.horasTrabajo,
      tamano: campos.tamano,
      cantidad: campos.cantidad,
    },
    tarifasDesdeGlobal(globales.costos),
    adicionalesDe(globales.precios, campos.extras, campos.envio),
  )

  const final = campos.manual || c.precioFinal
  // Lo que de verdad te queda: la utilidad menos el impuesto a la renta.
  const limpio = c.utilidad - c.renta

  const fila = (k: string, v: string, fuerte = false) => (
    <div
      key={k}
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        gap: 12,
        fontSize: 12,
        padding: '3px 0',
        fontWeight: fuerte ? 700 : 400,
        opacity: fuerte ? 1 : 0.7,
      }}
    >
      <span>{k}</span>
      <span style={{ fontVariantNumeric: 'tabular-nums' }}>{v}</span>
    </div>
  )

  return (
    <div className="field-type">
      <label className="field-label">Precio</label>

      <div
        style={{
          background: 'var(--theme-elevation-900)',
          color: 'var(--theme-elevation-0)',
          borderRadius: 6,
          padding: '14px 16px',
          marginBottom: 10,
        }}
      >
        <div style={{ fontSize: 28, fontWeight: 800, lineHeight: 1.1 }}>{soles(final)}</div>
        <div style={{ fontSize: 11, opacity: 0.65, marginTop: 2 }}>
          {campos.manual ? 'forzado a mano' : 'calculado'}
          {campos.cantidad > 1 && ` · ${soles(final / campos.cantidad)} por unidad`}
        </div>
      </div>

      {fila('Materiales y maquina', soles(c.subtotal))}
      {fila('Utilidad', soles(c.utilidad))}
      {fila('IGV', soles(c.igv))}
      {fila('Renta RER', soles(c.renta))}
      {fila('Te queda limpio', soles(limpio), true)}

      <p style={{ fontSize: 11, opacity: 0.55, marginTop: 10, lineHeight: 1.5 }}>
        Se recalcula mientras escribes. Al guardar se vuelve a calcular en el servidor, que es
        el que manda.
      </p>
    </div>
  )
}

/** Las tarifas, una sola vez. No cambian mientras rellenas un presupuesto. */
function useGlobales() {
  const [globales, setGlobales] = useState<Globales>()

  useEffect(() => {
    let vigente = true
    Promise.all([
      fetch('/api/globals/costos?depth=0', { credentials: 'include' }).then((r) => r.json()),
      fetch('/api/globals/precios?depth=0', { credentials: 'include' }).then((r) => r.json()),
    ])
      .then(([costos, precios]) => vigente && setGlobales({ costos, precios }))
      .catch(() => {})
    return () => {
      vigente = false
    }
  }, [])

  return globales
}
