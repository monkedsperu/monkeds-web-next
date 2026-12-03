'use client'

import { useFormFields } from '@payloadcms/ui'

/**
 * El precio, en grande, en la barra lateral.
 *
 * Es el único número que miras mientras ajustas gramos y horas, así que no
 * tiene sentido que esté enterrado entre veinte campos iguales. Debajo, el
 * IGV y lo que queda limpio, que es la otra cosa que se quiere saber.
 */

const soles = (n: number) =>
  'S/ ' + n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export function PrecioResumen() {
  const campos = useFormFields(([fields]) => ({
    final: Number(fields?.precioFinal?.value ?? 0),
    igv: Number(fields?.igv?.value ?? 0),
    subtotal: Number(fields?.subtotal?.value ?? 0),
    utilidad: Number(fields?.utilidad?.value ?? 0),
    renta: Number(fields?.renta?.value ?? 0),
    manual: fields?.precioManual?.value,
  }))

  if (!campos.final) {
    return (
      <div className="field-type">
        <label className="field-label">Precio final</label>
        <p style={{ fontSize: 13, opacity: 0.6, margin: 0 }}>
          Guarda para calcularlo.
        </p>
      </div>
    )
  }

  const fila = (k: string, v: string, fuerte = false) => (
    <div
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
      <label className="field-label">Precio final</label>

      <div
        style={{
          background: 'var(--theme-elevation-900)',
          color: 'var(--theme-elevation-0)',
          borderRadius: 6,
          padding: '14px 16px',
          marginBottom: 10,
        }}
      >
        <div style={{ fontSize: 28, fontWeight: 800, lineHeight: 1.1 }}>{soles(campos.final)}</div>
        <div style={{ fontSize: 11, opacity: 0.65, marginTop: 2 }}>
          IGV incluido{campos.manual ? ' · precio forzado a mano' : ''}
        </div>
      </div>

      {fila('Coste de producción', soles(campos.subtotal))}
      {fila('Utilidad', soles(campos.utilidad))}
      {fila('IGV', soles(campos.igv))}
      {fila('Renta RER', soles(campos.renta))}
      {fila('Te queda limpio', soles(campos.utilidad - campos.renta), true)}
    </div>
  )
}
