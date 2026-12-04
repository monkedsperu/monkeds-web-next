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
    solicitud: fields?.cotizacion?.value as number | string | undefined,
  }))
  const ofrecido = useOfrecido(campos.solicitud)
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

      {ofrecido && (
        <div
          style={{
            borderTop: '1px solid var(--theme-elevation-150)',
            marginTop: 10,
            paddingTop: 8,
            fontSize: 12,
          }}
        >
          <div style={{ opacity: 0.6, marginBottom: 4 }}>
            En la web se le ofrecio {soles(ofrecido.desde)} – {soles(ofrecido.hasta)}
          </div>
          <div style={{ fontWeight: 700, color: colorEncaje(final, ofrecido) }}>
            {textoEncaje(final, ofrecido)}
          </div>
        </div>
      )}

      <p style={{ fontSize: 11, opacity: 0.55, marginTop: 10, lineHeight: 1.5 }}>
        Se recalcula mientras escribes. Al guardar se vuelve a calcular en el servidor, que es
        el que manda.
      </p>
    </div>
  )
}

type Rango = { desde: number; hasta: number }

/**
 * Como queda tu precio frente a lo que la web le prometio.
 *
 * Importan los dos lados. Pasarse hace que el cliente se sienta
 * enganyado; quedarse corto es regalar trabajo, y encima le confirma que
 * el numero de la web era el bueno.
 */
function textoEncaje(precio: number, r: Rango) {
  if (precio < r.desde) {
    const dif = Math.round(((r.desde - precio) / r.desde) * 100)
    return `Te quedas ${dif}% por debajo de lo que esperaba pagar`
  }
  if (precio > r.hasta) {
    const dif = Math.round(((precio - r.hasta) / r.hasta) * 100)
    return `Te pasas ${dif}% de lo que se le ofrecio`
  }
  return 'Cae dentro de lo que se le ofrecio'
}

function colorEncaje(precio: number, r: Rango) {
  if (precio < r.desde) return 'var(--theme-warning-500, #d8a200)'
  if (precio > r.hasta) return 'var(--theme-error-500, #e2563c)'
  return 'var(--theme-success-500, #3cb371)'
}

/** El rango que la calculadora de la web le enseño a este cliente. */
function useOfrecido(id: number | string | undefined) {
  const [traido, setTraido] = useState<{ para: number | string; rango: Rango | null }>()

  useEffect(() => {
    if (!id) return
    let vigente = true
    fetch(`/api/solicitudes/${id}?depth=0`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!vigente) return
        const desde = Number(d?.estimadoDesde)
        const hasta = Number(d?.estimadoHasta)
        setTraido({
          para: id,
          rango: desde > 0 && hasta > 0 ? { desde, hasta } : null,
        })
      })
      .catch(() => vigente && setTraido({ para: id, rango: null }))
    return () => {
      vigente = false
    }
  }, [id])

  return id && traido?.para === id ? traido.rango : null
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
