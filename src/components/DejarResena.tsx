'use client'

import { useActionState, useState } from 'react'
import { dejarResena, type Gracias } from '@/app/(frontend)/seguimiento/acciones'
import { Icono } from './Iconos'

/**
 * Las estrellas y dos líneas, en la página de seguimiento de un pedido
 * entregado.
 *
 * Se pide aquí y no por correo porque es el momento: acaba de abrir la
 * caja y está mirando su pieza. Y se pide desde su enlace porque eso es
 * lo que prueba que compró -- una reseña que cualquiera puede escribir no
 * vale nada, ni para quien la lee ni para quien la recibe.
 *
 * El texto es opcional a propósito. Cinco estrellas sin texto cuestan dos
 * segundos y ya dicen algo; obligar a redactar es como se pierde a la
 * mayoría.
 */
export function DejarResena({ token }: { token: string }) {
  const [resultado, enviar, enviando] = useActionState<Gracias, FormData>(dejarResena, null)
  const [estrellas, setEstrellas] = useState(0)

  if (resultado?.gracias) {
    return (
      <div className="resena__gracias" role="status">
        <Icono nombre="check" grosor={1.8} />
        <p>
          Gracias. La leemos y la publicamos en la web; si pusiste algo que preferirías que no
          saliera, escríbenos y la quitamos.
        </p>
      </div>
    )
  }

  return (
    <form className="resena" action={enviar}>
      <input type="hidden" name="token" value={token} />
      {/* El honeypot: oculto para una persona, irresistible para un bot. */}
      <input type="text" name="web" tabIndex={-1} autoComplete="off" className="resena__trampa" />

      <h3 className="resena__titulo">¿Cómo quedó?</h3>
      <p className="resena__bajada">
        Si te gustó, decirlo aquí nos ayuda más que cualquier anuncio: el que entra a la web no
        nos conoce, y lo que diga alguien que ya recibió su pieza es lo único que no es publicidad.
      </p>

      <fieldset className="resena__estrellas">
        <legend className="resena__etq">Tu puntuación</legend>
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="resena__estrella" aria-label={`${n} de 5`}>
            <input
              type="radio"
              name="estrellas"
              value={n}
              required
              checked={estrellas === n}
              onChange={() => setEstrellas(n)}
            />
            <Icono nombre={n <= estrellas ? 'estrella' : 'estrellaVacia'} grosor={1.6} />
          </label>
        ))}
      </fieldset>

      <label className="resena__campo">
        <span className="resena__etq">Si quieres contar algo (opcional)</span>
        <textarea
          name="texto"
          rows={3}
          maxLength={1500}
          placeholder="Qué tal el acabado, el plazo, el trato…"
        />
      </label>

      <button className="btn btn--cat" type="submit" disabled={enviando || estrellas === 0}>
        {enviando ? 'Enviando…' : 'Enviar'}
      </button>

      {resultado?.error && (
        <p className="resena__error" role="alert">
          <Icono nombre="ojo" grosor={1.8} />
          {resultado.error}
        </p>
      )}
    </form>
  )
}
