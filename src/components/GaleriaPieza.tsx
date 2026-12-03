'use client'

import { useEffect, useState } from 'react'

type Foto = { img: { src: string; alt: string; width: number; height: number }; etiqueta: string }

/**
 * Galería de la pieza. Al cambiar de foto, la nueva se asienta desde el
 * desenfoque en vez de entrar tras un barrido: el ojo va a la figura, no al efecto.
 */
export function GaleriaPieza({ fotos, titulo }: { fotos: Foto[]; titulo: string }) {
  const [activa, setActiva] = useState(0)
  const [dentro, setDentro] = useState(false)

  // Arranca fuera y entra en el frame siguiente, para que la transición corra.
  useEffect(() => {
    // Reiniciar la clase y volver a ponerla en el frame siguiente es lo que
    // hace que la transicion corra de nuevo al cambiar de foto.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDentro(false)
    const id = requestAnimationFrame(() => setDentro(true))
    return () => cancelAnimationFrame(id)
  }, [activa])

  if (fotos.length === 0) return null
  const foto = fotos[activa]

  return (
    <div>
      <div className={`modal__foto revelado${dentro ? ' is-dentro' : ''}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={foto.img.src}
          src={foto.img.src}
          alt={foto.img.alt || `${titulo}, ${foto.etiqueta}`}
          width={foto.img.width}
          height={foto.img.height}
        />
      </div>

      {fotos.length > 1 && (
        <div className="galeria">
          <div className="galeria__tiras">
            {fotos.map((f, i) => (
              <button
                key={f.img.src + i}
                className="tira"
                type="button"
                aria-pressed={i === activa}
                aria-label={`Ver ${f.etiqueta}`}
                onClick={() => setActiva(i)}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={f.img.src} alt="" loading="lazy" />
                <span className="tira__et">{f.etiqueta}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
