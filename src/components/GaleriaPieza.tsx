'use client'

import { useState } from 'react'

type Foto = { img: { src: string; alt: string; width: number; height: number }; etiqueta: string }

/** Galería con barrido: la foto entra tras una línea de luz, como la
    plataforma de la impresora saliendo de la cuba. Se repite al cambiar. */
export function GaleriaPieza({ fotos, titulo }: { fotos: Foto[]; titulo: string }) {
  const [activa, setActiva] = useState(0)
  const [clave, setClave] = useState(0)

  if (fotos.length === 0) return null
  const foto = fotos[activa]

  function elegir(i: number) {
    setActiva(i)
    setClave((k) => k + 1) // remonta la imagen para que el barrido vuelva a correr
  }

  return (
    <div>
      <div className="modal__foto barrido is-revelando" key={clave}>
        <span className="barra-luz" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={foto.img.src} alt={foto.img.alt || `${titulo}, ${foto.etiqueta}`} width={foto.img.width} height={foto.img.height} />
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
                onClick={() => elegir(i)}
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
