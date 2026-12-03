'use client'

import { useState } from 'react'
import { useFormFields } from '@payloadcms/ui'

/**
 * El enlace del cliente, entero y con un botón de copiar.
 *
 * Antes este campo enseñaba solo el token: treinta y dos caracteres sin
 * significado que había que pegar a mano detrás de la URL. Ahora da lo que
 * de verdad se manda por WhatsApp.
 */
export function EnlacePresupuesto() {
  const token = useFormFields(([fields]) => fields?.token?.value as string | undefined)
  const [copiado, setCopiado] = useState(false)

  if (!token) {
    return (
      <div className="field-type">
        <label className="field-label">Enlace para el cliente</label>
        <p style={{ fontSize: 13, opacity: 0.6, margin: 0 }}>
          Se genera al guardar por primera vez.
        </p>
      </div>
    )
  }

  // En el navegador siempre hay origin; el dominio sale de la propia URL
  // del panel, así que funciona igual en monkeds.com y en el nip.io.
  const url = `${window.location.origin}/presupuesto/${token}`

  async function copiar() {
    try {
      await navigator.clipboard.writeText(url)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2000)
    } catch {
      // Sin permiso de portapapeles: que al menos pueda seleccionarlo.
      setCopiado(false)
    }
  }

  return (
    <div className="field-type">
      <label className="field-label">Enlace para el cliente</label>

      <input
        readOnly
        value={url}
        onFocus={(e) => e.currentTarget.select()}
        style={{
          width: '100%',
          fontSize: 12,
          fontFamily: 'monospace',
          padding: '8px 10px',
          borderRadius: 4,
          border: '1px solid var(--theme-elevation-150)',
          background: 'var(--theme-elevation-50)',
          color: 'var(--theme-elevation-800)',
        }}
      />

      <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
        <button
          type="button"
          onClick={copiar}
          className="btn btn--style-primary btn--size-small"
          style={{ margin: 0 }}
        >
          {copiado ? 'Copiado' : 'Copiar enlace'}
        </button>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn--style-secondary btn--size-small"
          style={{ margin: 0 }}
        >
          Ver
        </a>
      </div>

      <p style={{ fontSize: 11, opacity: 0.6, marginTop: 8, lineHeight: 1.5 }}>
        Cualquiera con el enlace puede verlo. No lleva tus costes: solo el precio, el plazo y
        qué incluye.
      </p>
    </div>
  )
}
