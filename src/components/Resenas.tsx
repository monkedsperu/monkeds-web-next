import type { Resena } from '@/payload-types'
import { Icono } from './Iconos'

/**
 * Lo que dicen los que ya recibieron su pieza.
 *
 * Quien entra a la portada no conoce el taller y esta a punto de mandar
 * varios cientos de soles por WhatsApp a un desconocido. Todo lo demas
 * que hay en la pagina lo dice Monkeds de si mismo; esto es lo unico que
 * no es publicidad.
 *
 * Sin reseñas publicadas no se pinta nada: un "todavia no hay opiniones"
 * resta mas de lo que suma.
 */

const estrellas = (n: number) => (
  <span className="resenas__estrellas" aria-label={`${n} de 5`}>
    {[1, 2, 3, 4, 5].map((i) => (
      <Icono key={i} nombre={i <= n ? 'estrella' : 'estrellaVacia'} grosor={1.6} />
    ))}
  </span>
)

export function Resenas({ resenas }: { resenas: Resena[] }) {
  if (!resenas.length) return null

  const media = resenas.reduce((a, r) => a + r.estrellas, 0) / resenas.length

  return (
    <div className="resenas">
      {/* La media solo cuando hay de donde sacarla: con dos reseñas, un
          "4.5 de 5" es una cifra con pinta de dato y sin dato detras. */}
      {resenas.length >= 3 && (
        <p className="resenas__media">
          {estrellas(Math.round(media))}
          <span>
            {(Math.round(media * 10) / 10).toLocaleString('es-PE')} de 5 · {resenas.length}{' '}
            {resenas.length === 1 ? 'opinión' : 'opiniones'}
          </span>
        </p>
      )}

      <ul className="resenas__lista">
        {resenas.map((r) => (
          <li className="resenas__item" key={r.id}>
            {estrellas(r.estrellas)}
            {r.texto && <blockquote className="resenas__texto">{r.texto}</blockquote>}
            <p className="resenas__quien">
              <b>{r.cliente}</b>
              {r.queEncargo && <span>{r.queEncargo}</span>}
            </p>
            {r.respuesta && <p className="resenas__respuesta">{r.respuesta}</p>}
          </li>
        ))}
      </ul>
    </div>
  )
}
