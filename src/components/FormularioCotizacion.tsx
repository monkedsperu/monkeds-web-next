'use client'

import { useState } from 'react'
import { Icono } from './Iconos'

type Estado = 'quieto' | 'enviando' | 'listo' | 'error'

/** Alternativa a WhatsApp para quien prefiere que le escribamos nosotros. */
export function FormularioCotizacion({ resumen }: { resumen?: string }) {
  const [estado, setEstado] = useState<Estado>('quieto')
  const [error, setError] = useState('')

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const datos = Object.fromEntries(new FormData(e.currentTarget))
    setEstado('enviando')
    setError('')
    try {
      const r = await fetch('/api/cotizar', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          ...datos,
          mensaje: [resumen, datos.mensaje].filter(Boolean).join('\n\n'),
        }),
      })
      const data = (await r.json()) as { ok?: boolean; error?: string }
      if (!r.ok || !data.ok) throw new Error(data.error || 'No pudimos enviar tu mensaje.')
      setEstado('listo')
    } catch (err) {
      setEstado('error')
      setError(err instanceof Error ? err.message : 'No pudimos enviar tu mensaje.')
    }
  }

  if (estado === 'listo') {
    return (
      <div className="form-ok">
        <Icono nombre="check" grosor={2.4} />
        <div>
          <b>Recibido.</b>
          <p>Te escribimos por WhatsApp en cuanto podamos.</p>
        </div>
      </div>
    )
  }

  return (
    <form className="form-contacto" onSubmit={enviar}>
      <p className="campo__d">
        ¿Prefieres que te escribamos nosotros? Déjanos tus datos y te buscamos.
      </p>

      {/* Honeypot: invisible para una persona, irresistible para un bot. */}
      <input
        type="text"
        name="web"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, opacity: 0 }}
      />

      <div className="form-contacto__fila">
        <label>
          <span className="spec__k">Tu nombre</span>
          <input name="nombre" required minLength={2} maxLength={80} autoComplete="name" />
        </label>
        <label>
          <span className="spec__k">WhatsApp</span>
          <input name="whatsapp" required inputMode="tel" placeholder="9XX XXX XXX" autoComplete="tel" />
        </label>
      </div>
      <label>
        <span className="spec__k">Qué personaje quieres (opcional)</span>
        <textarea name="mensaje" rows={3} maxLength={2000} />
      </label>

      {estado === 'error' && <p className="form-error">{error}</p>}

      <button className="btn btn--linea" type="submit" disabled={estado === 'enviando'}>
        {estado === 'enviando' ? 'Enviando…' : 'Que me escriban'}
      </button>
    </form>
  )
}
