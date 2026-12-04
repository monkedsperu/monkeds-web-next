'use client'

import Link from 'next/link'
import { useRef } from 'react'
import { Icono } from './Iconos'
import { descuento, disponibilidad, imagen, soles } from '@/lib/formato'
import type { Pieza } from '@/payload-types'

const MAX_TILT = 9

export function PiezaCard({ pieza }: { pieza: Pieza }) {
  const envoltura = useRef<HTMLDivElement>(null)
  const tarjeta = useRef<HTMLSpanElement>(null)

  const foto = imagen(pieza.portada, 'card', true)
  const estado = disponibilidad(pieza)
  const dto = descuento(pieza)

  function seguir(e: React.PointerEvent) {
    // Solo mouse: en tactil el dedo viene a scrollear, no a inclinar la foto.
    if (e.pointerType !== 'mouse') return
    const env = envoltura.current
    const card = tarjeta.current
    if (!env || !card) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const r = env.getBoundingClientRect()
    const px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width))
    const py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))
    env.classList.add('is-hover')
    card.classList.add('is-tilting')
    card.style.setProperty('--tilt-ry', `${((px - 0.5) * MAX_TILT).toFixed(2)}deg`)
    card.style.setProperty('--tilt-rx', `${((0.5 - py) * MAX_TILT).toFixed(2)}deg`)
  }

  function soltar() {
    const env = envoltura.current
    const card = tarjeta.current
    if (!env || !card) return
    env.classList.remove('is-hover')
    card.classList.remove('is-tilting')
    card.style.setProperty('--tilt-rx', '0deg')
    card.style.setProperty('--tilt-ry', '0deg')
  }

  return (
    <div
      className="t-tilt"
      ref={envoltura}
      onPointerMove={seguir}
      onPointerUp={soltar}
      onPointerCancel={soltar}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse') soltar()
      }}
    >
      <Link className="pieza" href={`/pieza/${pieza.slug}`}>
        <span className="t-tilt-card" ref={tarjeta}>
          {foto && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={foto.src}
              srcSet={foto.srcSet}
              sizes="(max-width: 560px) 92vw, (max-width: 1100px) 46vw, 23vw"
              alt={foto.alt || pieza.titulo}
              width={foto.width}
              height={foto.height}
              loading="lazy"
            />
          )}
          <span className="pieza__sellos">
            {dto > 0 && <span className="sello oferta">−{dto}%</span>}
            {pieza.yaVendida && <span className="sello sello--negro">Portafolio</span>}
          </span>
          <span className="pieza__ver">
            <Icono nombre="ojo" />
            Ver pieza
          </span>
        </span>

        <span className="pieza__cuerpo">
          <span className="pieza__titulo">{pieza.titulo}</span>
          <span className="pieza__meta">
            {[pieza.obra, pieza.escala && pieza.escala !== 'otra' ? `escala ${pieza.escala}` : null]
              .filter(Boolean)
              .join(' · ')}
          </span>
          <span className="pieza__fila">
            <span className="pieza__precio">
              {pieza.precioAntes ? <small className="precio-antes">{soles(pieza.precioAntes)}</small> : null}
              {pieza.precio ? (
                <>
                  {pieza.modoVenta !== 'stock' && <small>desde </small>}
                  {soles(pieza.precio)}
                </>
              ) : (
                'Consultar'
              )}
            </span>
            <span className={`sello ${estado.clase}`}>{estado.texto}</span>
          </span>
        </span>
      </Link>
    </div>
  )
}
