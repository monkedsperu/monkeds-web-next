'use client'

import { useActionState, useState } from 'react'
import { avisame, type Apuntado } from '@/app/(frontend)/pieza/acciones'
import { Captcha } from './Captcha'
import { Icono } from './Iconos'

/**
 * "Avísame cuando la hagas", en la ficha de una pieza que todavía no está.
 *
 * El que llega a una pieza por encargo y no se decide hoy no es una visita
 * perdida: es la más valiosa del catálogo, porque ya sabe qué quiere y solo
 * le falta el momento. Hasta ahora se iba sin dejar nada.
 *
 * Pide el número y nada más. Un formulario con correo, dirección y mensaje
 * obligatorio recoge a la mitad de gente, y para lo que sirve esto —saber
 * qué personaje tiene cola— sobra con poder escribirle.
 *
 * El captcha se dibuja solo después de abrir el formulario. Montarlo de
 * entrada cargaría el script de Cloudflare en las treinta fichas del
 * catálogo para los que ni van a pulsar el botón, y el servidor tiene dos
 * gigas de memoria.
 */

const HAY_CAPTCHA = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY)

export function Avisame({
  pieza,
  esperando,
}: {
  pieza: number
  /** Cuántos la están esperando ya. Cero no se enseña. */
  esperando: number
}) {
  const [resultado, enviar, enviando] = useActionState<Apuntado, FormData>(avisame, null)
  const [abierto, setAbierto] = useState(false)
  const [token, setToken] = useState('')

  if (resultado?.listo) {
    return (
      <div className="avisame avisame--listo" role="status">
        <Icono nombre="check" grosor={1.8} />
        <p>
          Apuntado. Si abrimos una tirada de esta pieza te escribimos por WhatsApp, y vas primero
          en la lista.
        </p>
      </div>
    )
  }

  if (!abierto) {
    return (
      <div className="avisame">
        <button type="button" className="btn btn--linea" onClick={() => setAbierto(true)}>
          <Icono nombre="reloj" grosor={1.8} />
          Avísame si la hacen en tirada
        </button>
        {esperando > 0 && (
          <p className="avisame__cola">
            {esperando === 1 ? 'Otra persona la está esperando' : `${esperando} personas la están esperando`}
            . Cuando se junten varias, la hacemos en tirada.
          </p>
        )}
      </div>
    )
  }

  return (
    <form className="avisame" action={enviar}>
      <input type="hidden" name="pieza" value={pieza} />
      {/* El honeypot: oculto para una persona, irresistible para un bot. */}
      <input type="text" name="web" tabIndex={-1} autoComplete="off" className="avisame__trampa" />

      <p className="avisame__bajada">
        Cuando varias personas quieren la misma pieza la hacemos en tanda numerada, y sale más
        barata que por encargo. Déjanos tu WhatsApp y te avisamos. No lo usamos para nada más.
      </p>

      <div className="avisame__campos">
        <label className="avisame__campo">
          <span className="avisame__etq">Tu nombre (opcional)</span>
          <input type="text" name="nombre" maxLength={80} autoComplete="name" />
        </label>
        <label className="avisame__campo">
          <span className="avisame__etq">WhatsApp</span>
          <input
            type="tel"
            name="whatsapp"
            required
            inputMode="tel"
            autoComplete="tel"
            placeholder="999 888 777"
          />
        </label>
      </div>

      {HAY_CAPTCHA && (
        <>
          <Captcha alToken={setToken} />
          <input type="hidden" name="captcha" value={token} />
        </>
      )}

      <button
        className="btn btn--cat"
        type="submit"
        disabled={enviando || (HAY_CAPTCHA && !token)}
      >
        {enviando ? 'Apuntando…' : 'Avísame'}
      </button>

      {resultado?.error && (
        <p className="avisame__error" role="alert">
          <Icono nombre="ojo" grosor={1.8} />
          {resultado.error}
        </p>
      )}
    </form>
  )
}
