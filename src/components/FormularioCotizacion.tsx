'use client'

import { useState } from 'react'
import { Captcha } from './Captcha'
import { Icono } from './Iconos'

type Estado = 'quieto' | 'enviando' | 'listo' | 'error'

const HAY_CAPTCHA = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY)

/** Alternativa a WhatsApp para quien prefiere que le escribamos nosotros. */
export function FormularioCotizacion({
  resumen,
  desde,
  hasta,
  eleccion,
}: {
  resumen?: string
  /* El rango que la calculadora le acaba de enseñar. Viaja como numero y
     no solo dentro del texto del resumen, para poder comparar despues el
     presupuesto de verdad contra lo que se le ofrecio. */
  desde?: number
  hasta?: number
  /* Lo que marco en la calculadora. Viaja como datos y no solo dentro
     del texto del resumen, para que el presupuesto pueda rellenarse con
     ello en vez de obligar a releer un parrafo y teclearlo otra vez. */
  eleccion?: Record<string, string | number | undefined>
}) {
  const [estado, setEstado] = useState<Estado>('quieto')
  const [error, setError] = useState('')
  const [token, setToken] = useState('')
  // Cambiarlo vuelve a dibujar el widget. Los tokens de Turnstile valen una
  // sola vez: si el envío falla, el que teníamos ya está gastado.
  const [intento, setIntento] = useState(0)

  /**
   * De donde viene el visitante.
   *
   * Solo lo sabe el navegador: la campaña va en la URL (utm_source) y la
   * pagina anterior, en document.referrer. El servidor no puede deducirlo,
   * porque para cuando llega este envio el referer ya es nuestra propia
   * pagina.
   *
   * No se guarda nada de la persona: la campaña o el dominio de donde
   * salto, nada mas.
   */
  function deDondeViene(): string | undefined {
    try {
      const url = new URL(window.location.href)
      const utm = ['utm_source', 'utm_medium', 'utm_campaign']
        .map((k) => url.searchParams.get(k))
        .filter(Boolean)
        .join(' / ')
      if (utm) return utm
      const previa = document.referrer
      if (!previa) return undefined
      const host = new URL(previa).hostname
      // Saltar entre paginas del propio sitio no es un origen.
      return host === window.location.hostname ? undefined : host
    } catch {
      return undefined
    }
  }

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const datos = Object.fromEntries(new FormData(e.currentTarget))

    // Sin token no se llama a la API. El límite por IP se cuenta antes de
    // mirar el captcha, así que un envío condenado al fallo le gastaría al
    // visitante uno de sus cinco intentos por hora.
    if (HAY_CAPTCHA && !token) {
      setEstado('error')
      setError('Espera un segundo a que termine la verificación y vuelve a enviar.')
      return
    }

    setEstado('enviando')
    setError('')
    try {
      const r = await fetch('/api/cotizar', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          ...datos,
          captcha: token,
          mensaje: [resumen, datos.mensaje].filter(Boolean).join('\n\n'),
          estimadoDesde: desde,
          estimadoHasta: hasta,
          eleccion,
          origen: deDondeViene(),
        }),
      })
      const data = (await r.json()) as { ok?: boolean; error?: string }
      if (!r.ok || !data.ok) throw new Error(data.error || 'No pudimos enviar tu mensaje.')
      setEstado('listo')
    } catch (err) {
      setEstado('error')
      setError(err instanceof Error ? err.message : 'No pudimos enviar tu mensaje.')
      setToken('')
      setIntento((n) => n + 1)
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

      <Captcha key={intento} alToken={setToken} />

      {estado === 'error' && <p className="form-error">{error}</p>}

      <button className="btn btn--linea" type="submit" disabled={estado === 'enviando'}>
        {estado === 'enviando' ? 'Enviando…' : 'Que me escriban'}
      </button>
    </form>
  )
}
