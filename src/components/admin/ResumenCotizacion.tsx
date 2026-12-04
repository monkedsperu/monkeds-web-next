'use client'

import { useEffect, useState } from 'react'
import { useFormFields } from '@payloadcms/ui'

/**
 * El total de la cotizacion, en vivo, y los numeros del presupuesto del
 * que sale.
 *
 * Los del presupuesto son solo para mirar: estan aqui para saber que
 * estas descontando y cuanto margen te queda despues del ajuste, sin
 * tener que abrir la otra pantalla y volver.
 *
 * El total se recalcula mientras escribes el ajuste. Al guardar lo vuelve
 * a calcular el servidor, que es quien manda.
 */

const soles = (n: number) =>
  'S/ ' + n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const num = (v: unknown) => (typeof v === 'number' ? v : Number(v) || 0)
const r2 = (n: number) => Math.round(n * 100) / 100

type Presupuesto = {
  precioFinal?: number | null
  subtotal?: number | null
  utilidad?: number | null
  renta?: number | null
  desglose?: { concepto?: string | null; monto?: number | null }[] | null
}

/** Lo que te pagas por tus horas, que va dentro del coste. */
function trabajoDe(p: Presupuesto) {
  return (p.desglose ?? [])
    .filter((l) => (l.concepto ?? '').toLowerCase().startsWith('trabajo'))
    .reduce((s, l) => s + (l.monto ?? 0), 0)
}

export function ResumenCotizacion() {
  const campos = useFormFields(([fields]) => ({
    base: num(fields?.precioBase?.value),
    ajuste: num(fields?.ajuste?.value),
    cantidad: num(fields?.cantidad?.value) || 1,
    presupuesto: fields?.presupuesto?.value as number | string | undefined,
  }))
  const presu = usePresupuesto(campos.presupuesto)
  const [pctIgv, setPctIgv] = useState(18)

  useEffect(() => {
    let vigente = true
    fetch('/api/globals/costos?depth=0', { credentials: 'include' })
      .then((r) => r.json())
      .then((c) => vigente && setPctIgv(c?.pctIgv ?? 18))
      .catch(() => {})
    return () => {
      vigente = false
    }
  }, [])

  const total = Math.max(0, r2(campos.base + campos.ajuste))
  const subtotal = r2(total / (1 + pctIgv / 100))
  const igv = r2(total - subtotal)
  /*
   * Lo que acabas llevandote: tus horas, que van dentro del coste, mas la
   * ganancia, menos la renta, menos lo que le rebajaste al cliente.
   *
   * La ganancia sola nunca lo dijo, porque tu trabajo se cobra como
   * coste y una parte de ese "coste" es tu sueldo.
   */
  const teLlevas = presu
    ? r2(trabajoDe(presu) + (presu.utilidad ?? 0) - (presu.renta ?? 0) + Math.min(0, campos.ajuste))
    : null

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
      <label className="field-label">Total a cobrar</label>

      <div
        style={{
          background: 'var(--theme-elevation-900)',
          color: 'var(--theme-elevation-0)',
          borderRadius: 6,
          padding: '14px 16px',
          marginBottom: 10,
        }}
      >
        <div style={{ fontSize: 28, fontWeight: 800, lineHeight: 1.1 }}>{soles(total)}</div>
        <div style={{ fontSize: 11, opacity: 0.65, marginTop: 2 }}>
          IGV incluido
          {campos.cantidad > 1 && ` · ${soles(total / campos.cantidad)} por unidad`}
        </div>
      </div>

      {campos.base === 0 && campos.presupuesto ? (
        <p style={{ fontSize: 12, opacity: 0.7, margin: '0 0 6px', lineHeight: 1.5 }}>
          Al guardar se copia aqui todo lo del presupuesto: la pieza, la ficha, el desglose y
          el precio ({soles(presu?.precioFinal ?? 0)}). No hace falta escribirlo.
        </p>
      ) : (
        fila('Precio del presupuesto', soles(campos.base))
      )}
      {campos.ajuste !== 0 &&
        fila(campos.ajuste < 0 ? 'Descuento' : 'Redondeo', soles(campos.ajuste))}
      {fila(`Subtotal sin IGV`, soles(subtotal))}
      {fila(`IGV ${pctIgv}%`, soles(igv))}

      {presu && (
        <>
          <div
            style={{
              borderTop: '1px solid var(--theme-elevation-150)',
              margin: '10px 0 6px',
              paddingTop: 8,
              fontSize: 11,
              textTransform: 'uppercase',
              letterSpacing: '.06em',
              opacity: 0.5,
            }}
          >
            Del presupuesto · solo para mirar
          </div>
          {fila('Cuesta hacerla', soles(presu.subtotal ?? 0))}
          {fila('Ganancia de la empresa', soles(presu.utilidad ?? 0))}
          {teLlevas !== null && fila('Te llevas', soles(teLlevas), true)}
          {/* Antes de guardar por primera vez no hay nada copiado todavia:
              avisar de que "no coincide" ahi es gritar por lo que aun no
              ha pasado. */}
          {campos.base > 0 && campos.base !== (presu.precioFinal ?? 0) && (
            <p style={{ fontSize: 11, color: 'var(--theme-error-500)', marginTop: 8 }}>
              El precio de arriba no coincide con el del presupuesto (
              {soles(presu.precioFinal ?? 0)}). Lo cambiaste a mano, o el presupuesto se
              recalculo despues.
            </p>
          )}
        </>
      )}
    </div>
  )
}

function usePresupuesto(id: number | string | undefined) {
  const [traido, setTraido] = useState<{ para: number | string; doc: Presupuesto | null }>()

  useEffect(() => {
    if (!id) return
    let vigente = true
    fetch(`/api/presupuestos/${id}?depth=0`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => vigente && setTraido({ para: id, doc: d }))
      .catch(() => vigente && setTraido({ para: id, doc: null }))
    return () => {
      vigente = false
    }
  }, [id])

  return id && traido?.para === id ? traido.doc : null
}
