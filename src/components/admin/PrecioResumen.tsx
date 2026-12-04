'use client'

import { useEffect, useState } from 'react'
import { useFormFields } from '@payloadcms/ui'
import { adicionalesDe, costear, tarifasDesdeGlobal, type Tamano } from '@/lib/costeo'
import { encaje, rangoOfrecido, type Rango } from '@/lib/solicitud'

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
const r2 = (n: number) => Math.round(n * 100) / 100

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
    campos.manual,
  )

  const final = c.precioFinal
  const aviso = ofrecido ? encaje(final, ofrecido) : null
  // Cuanto te separas del precio que salia del calculo.
  const desvio = c.forzado ? r2(final - c.precioCalculado) : 0
  const pctDesvio = c.precioCalculado ? Math.round((desvio / c.precioCalculado) * 100) : 0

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
          {c.forzado ? 'puesto a mano' : 'calculado'}
          {campos.cantidad > 1 && ` · ${soles(final / campos.cantidad)} por unidad`}
        </div>
        {/* Al forzar, lo util no es el numero sino cuanto te separa del
            que salia: un 20% abajo se decide distinto que un 2%. */}
        {c.forzado && (
          <div style={{ fontSize: 11, marginTop: 6, opacity: 0.85 }}>
            El calculo daba {soles(c.precioCalculado)} ·{' '}
            <b style={{ color: desvio < 0 ? '#ffb4a2' : '#b7e4c7' }}>
              {desvio < 0 ? '−' : '+'}
              {soles(Math.abs(desvio))} ({pctDesvio > 0 ? '+' : ''}
              {pctDesvio}%)
            </b>
          </div>
        )}
      </div>

      <div className="mk-desglose">
        <div className="mk-desglose__t">Lo que cuesta hacerla</div>
        {fila('Materiales', soles(c.grupos.materiales))}
        {fila('Maquina (desgaste y luz)', soles(c.grupos.maquina))}
        {fila('Tus horas de trabajo', soles(c.grupos.trabajo))}
        {fila('Cuesta hacerla', soles(c.subtotal), true)}
      </div>

      <div className="mk-desglose">
        <div className="mk-desglose__t">Tu ganancia</div>
        {fila('Ganancia de la empresa', soles(c.utilidad), true)}
        {c.adicionales > 0 && fila('Extras y envio (van al proveedor)', soles(c.adicionales))}
      </div>

      {/* Separados de la ganancia a proposito: esto se cobra al cliente
          pero no es dinero tuyo, se le entrega a SUNAT. */}
      <div className="mk-desglose">
        <div className="mk-desglose__t">Impuestos · no son tuyos</div>
        {fila('IGV que cobras y entregas', soles(c.igv))}
        {fila('Renta RER', soles(c.renta))}
      </div>

      <div className="mk-desglose mk-desglose--fin">
        {fila('Te llevas', soles(c.teLlevas), true)}
        <p>
          Tus horas ({soles(c.grupos.trabajo)}) mas la ganancia ({soles(c.utilidad)}) menos la
          renta ({soles(c.renta)}). Tu trabajo se cobra como coste, asi que la ganancia sola no
          dice lo que acabas llevandote.
        </p>
      </div>

      {aviso && (
        <div className={`mk-encaje mk-encaje--${aviso.nivel}`}>
          <div className="mk-encaje__k">
            En la web se le ofrecio {soles(ofrecido!.desde)} – {soles(ofrecido!.hasta)}
          </div>
          <div className="mk-encaje__v">{aviso.texto}</div>
          {aviso.nivel === 'alarma' && (
            <div className="mk-encaje__f">
              Un desvio asi suele ser un cero de mas o unos gramos mal puestos. Revisa antes de
              mandarlo.
            </div>
          )}
        </div>
      )}

      <p style={{ fontSize: 11, opacity: 0.55, marginTop: 10, lineHeight: 1.5 }}>
        Se recalcula mientras escribes. Al guardar se vuelve a calcular en el servidor, que es
        el que manda.
      </p>
    </div>
  )
}

/** El rango que la calculadora de la web le enseño a este cliente. */
function useOfrecido(id: number | string | undefined) {
  const [traido, setTraido] = useState<{ para: number | string; rango: Rango | null }>()

  useEffect(() => {
    if (!id) return
    let vigente = true
    fetch(`/api/solicitudes/${id}?depth=0`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => vigente && setTraido({ para: id, rango: rangoOfrecido(d) }))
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
