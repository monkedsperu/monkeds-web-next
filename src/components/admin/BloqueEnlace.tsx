'use client'

import { useState } from 'react'
import { conGuion, LARGO_CODIGO } from '@/lib/codigo'

/**
 * Un enlace para el cliente: la URL entera, un botón de copiar y uno de
 * abrir. Lo comparten el presupuesto y el seguimiento del pedido.
 *
 * Existe porque enseñar el token pelado no sirve de nada: son treinta y
 * seis caracteres sin significado que había que pegar a mano detrás del
 * dominio, con un carácter mal copiado dando 404.
 */
export function BloqueEnlace({
  etiqueta,
  url,
  codigo,
  nota,
  children,
}: {
  etiqueta: string
  url: string
  /** El codigo corto, para dictarlo por telefono o pegarlo en el buscador. */
  codigo?: string
  nota?: string
  /** Botones extra, como el de mandar por WhatsApp. */
  children?: React.ReactNode
}) {
  const [copiado, setCopiado] = useState(false)

  async function copiar(texto: string) {
    try {
      await navigator.clipboard.writeText(texto)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2000)
    } catch {
      // Sin permiso de portapapeles: que al menos pueda seleccionarlo.
      setCopiado(false)
    }
  }

  return (
    <div className="field-type">
      <label className="field-label">{etiqueta}</label>

      {/*
        El codigo, grande y separado.

        El enlace sirve para pegarlo en el chat; el codigo sirve para
        dictarlo por telefono y para que el cliente lo escriba en
        /seguimiento el dia que pierda el enlace en la conversacion.
      */}
      {codigo?.length === LARGO_CODIGO && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            marginBottom: 10,
            padding: '10px 12px',
            borderRadius: 4,
            background: 'var(--theme-elevation-50)',
            border: '1px solid var(--theme-elevation-150)',
          }}
        >
          <code
            style={{
              fontSize: 20,
              fontWeight: 700,
              letterSpacing: '.14em',
              color: 'var(--theme-elevation-1000)',
            }}
          >
            {conGuion(codigo)}
          </code>
          <button
            type="button"
            onClick={() => void copiar(conGuion(codigo))}
            className="btn btn--style-secondary btn--size-small"
            style={{ margin: 0, marginLeft: 'auto' }}
          >
            Copiar codigo
          </button>
        </div>
      )}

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

      <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={() => void copiar(url)}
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
        {children}
      </div>

      {nota && (
        <p style={{ fontSize: 11, opacity: 0.6, marginTop: 8, lineHeight: 1.5 }}>{nota}</p>
      )}
    </div>
  )
}

/** Lo que se enseña mientras el token todavía no existe. */
export function SinEnlace({ etiqueta, texto }: { etiqueta: string; texto: string }) {
  return (
    <div className="field-type">
      <label className="field-label">{etiqueta}</label>
      <p style={{ fontSize: 13, opacity: 0.6, margin: 0 }}>{texto}</p>
    </div>
  )
}
