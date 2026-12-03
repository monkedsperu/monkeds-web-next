'use client'

/**
 * La foto del inicio, turnándose entre varias piezas con un fundido.
 *
 * No es decoración: al cambiar la pieza cambian también el pie y la marca
 * encendida de la regla, así que lo que se ve es el mismo taller midiendo
 * cosas de distinto tamaño. Con una sola pieza queda una foto fija, igual
 * que antes.
 *
 * Las piezas y los segundos salen del panel, en Contenido → Inicio.
 */

import { useEffect, useRef, useState } from 'react'

export type Diapositiva = {
  src: string
  srcSet?: string
  alt: string
  ancho: number
  alto: number
  titulo: string
  obra?: string
  escala?: string
  alturaCm?: number
}

/** Las marcas de la regla, de arriba abajo, en centímetros. */
const MARCAS = [45, 40, 30, 20, 10, 0]

/** Qué marca se enciende para una altura dada: la más cercana. */
function marcaDe(cm?: number | null) {
  if (!cm) return 2 // 30 cm, el tamaño corriente de una figura
  let mejor = 0
  for (let i = 1; i < MARCAS.length; i++) {
    if (Math.abs(MARCAS[i] - cm) < Math.abs(MARCAS[mejor] - cm)) mejor = i
  }
  return mejor
}

export function HeroPieza({
  piezas,
  segundos = 5,
}: {
  piezas: Diapositiva[]
  segundos?: number
}) {
  const [i, setI] = useState(0)
  const indice = useRef(0)
  // Al principio solo existe la primera foto. `loading="lazy"` no bastaba:
  // las cuatro estan apiladas dentro de la pantalla, y el navegador las baja
  // igual aunque esten transparentes. Las demas entran al DOM despues de
  // pintar, para no competir con la imagen grande de la portada.
  const [todas, setTodas] = useState(false)

  useEffect(() => {
    if (piezas.length < 2) return
    const t = setTimeout(() => setTodas(true), 1200)
    return () => clearTimeout(t)
  }, [piezas.length])

  useEffect(() => {
    if (piezas.length < 2) return
    // Quien pidió menos movimiento se queda con la primera foto.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setInterval(() => {
      indice.current = (indice.current + 1) % piezas.length
      setI(indice.current)
    }, Math.max(2, segundos) * 1000)
    return () => clearInterval(t)
  }, [piezas.length, segundos])

  if (piezas.length === 0) return null
  const actual = piezas[i]
  const encendida = marcaDe(actual.alturaCm)

  return (
    <div className="hero__pieza">
      <div className="regla" aria-hidden="true">
        {MARCAS.map((m, n) => (
          <span key={m} className={`regla__m${n === encendida ? ' regla__m--on' : ''}`}>
            {n === 0 ? `${m} cm` : m}
          </span>
        ))}
      </div>

      <figure className="hero__marco" style={{ margin: 0 }}>
        {(todas ? piezas : piezas.slice(0, 1)).map((p, n) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={p.src}
            className={`hero__foto${n === i ? ' hero__foto--on' : ''}`}
            src={p.src}
            srcSet={p.srcSet}
            sizes="(max-width: 900px) 92vw, 34vw"
            alt={p.alt}
            width={p.ancho}
            height={p.alto}
            // Solo la primera entra en la carga inicial: es la imagen grande de
            // la portada. Las otras no se ven hasta el primer cambio, asi que
            // bajarlas de entrada era pagar tres fotos que nadie estaba mirando.
            loading={n === 0 ? 'eager' : 'lazy'}
            fetchPriority={n === 0 ? 'high' : 'low'}
            decoding={n === 0 ? 'sync' : 'async'}
            aria-hidden={n === i ? undefined : true}
          />
        ))}

        <figcaption className="hero__etiqueta">
          <span>
            {actual.titulo}
            {actual.obra ? ` · ${actual.obra}` : ''}
          </span>
          <span>
            {actual.escala && actual.escala !== 'otra' ? `${actual.escala} · ` : ''}
            {actual.alturaCm ? `${actual.alturaCm} cm` : ''}
          </span>
        </figcaption>

        {piezas.length > 1 && (
          <div className="hero__puntos">
            {piezas.map((p, n) => (
              <button
                key={p.src}
                type="button"
                className={`hero__punto${n === i ? ' hero__punto--on' : ''}`}
                aria-label={`Ver ${p.titulo}`}
                aria-current={n === i}
                onClick={() => {
                  indice.current = n
                  setI(n)
                }}
              />
            ))}
          </div>
        )}
      </figure>
    </div>
  )
}
