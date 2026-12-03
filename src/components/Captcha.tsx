'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * El widget de Turnstile, la mitad de cliente de lo que valida
 * `src/lib/puerta.ts`. Cloudflare mira el navegador por detrás y, si parece
 * una persona, entrega un token que el servidor comprueba contra ellos.
 *
 * Se dibuja en modo explícito y no con el `class="cf-turnstile"` de la
 * documentación: el modo automático solo recorre el DOM una vez, al cargar
 * el script, y aquí el formulario puede aparecer después de una navegación
 * del cliente, cuando ese barrido ya pasó.
 */

const CLAVE = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

type Turnstile = {
  render: (el: HTMLElement, opciones: Record<string, unknown>) => string
  remove: (id: string) => void
}

declare global {
  interface Window {
    turnstile?: Turnstile
  }
}

/** Mete el script una sola vez, aunque haya varios formularios en la página. */
function cargarScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve()

  const yaEsta = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT}"]`)
  if (yaEsta) {
    return new Promise((bien, mal) => {
      yaEsta.addEventListener('load', () => bien())
      yaEsta.addEventListener('error', () => mal(new Error('turnstile no cargó')))
    })
  }

  return new Promise((bien, mal) => {
    const s = document.createElement('script')
    s.src = SCRIPT
    s.async = true
    s.defer = true
    s.onload = () => bien()
    s.onerror = () => mal(new Error('turnstile no cargó'))
    document.head.appendChild(s)
  })
}

export function Captcha({ alToken }: { alToken: (token: string) => void }) {
  const caja = useRef<HTMLDivElement>(null)
  const [fallo, setFallo] = useState(false)

  // El callback va por referencia para que el efecto no dependa de él: si
  // el padre pasa una función nueva en cada render, el widget se destruiria
  // y volveria a dibujarse sin parar.
  const cb = useRef(alToken)
  useEffect(() => {
    cb.current = alToken
  }, [alToken])

  useEffect(() => {
    if (!CLAVE) return
    let id: string | undefined
    let vivo = true

    cargarScript()
      .then(() => {
        if (!vivo || !caja.current || !window.turnstile) return
        id = window.turnstile.render(caja.current, {
          sitekey: CLAVE,
          theme: 'auto',
          callback: (token: string) => cb.current(token),
          // El token caduca a los cinco minutos. Si alguien deja el
          // formulario abierto, hay que saber que ya no vale.
          'expired-callback': () => cb.current(''),
          'error-callback': () => {
            cb.current('')
            setFallo(true)
          },
        })
      })
      .catch(() => setFallo(true))

    return () => {
      vivo = false
      if (id && window.turnstile) window.turnstile.remove(id)
    }
  }, [])

  // Sin clave configurada no se dibuja nada. En desarrollo el servidor deja
  // pasar; en produccion rechaza, que es lo que queremos si falta la clave.
  if (!CLAVE) return null

  return (
    <div className="captcha">
      <div ref={caja} />
      {fallo && (
        <p className="form-error">
          No pudimos cargar la verificación. Recarga la página, o escríbenos por WhatsApp.
        </p>
      )}
    </div>
  )
}
