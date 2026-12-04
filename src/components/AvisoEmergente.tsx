'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Icono } from './Iconos'

const LLAVE = 'monkeds-aviso'

export type DatosAviso = {
  version: string
  titulo: string
  etiqueta?: string | null
  mensaje: string
  donde: string
  retrasoSeg: number
  botonTexto?: string | null
  botonEnlace?: string | null
  imagen?: { src: string; alt: string; width: number; height: number } | null
  /** Ya formateado ("S/ 450"). Solo cuando el cartel destaca una pieza. */
  precio?: string | null
}

/**
 * El cartel que el admin prende desde el panel.
 *
 * Es un <dialog> de verdad, no un div con position:fixed: el navegador ya
 * trae el foco atrapado, el fondo inerte y el cierre con Escape. Quien lo
 * cierra no lo vuelve a ver hasta que el admin cambie la version del aviso.
 */
export function AvisoEmergente({ aviso }: { aviso: DatosAviso }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [montado, setMontado] = useState(false)
  const ruta = usePathname()

  const recordar = useCallback(() => {
    try {
      localStorage.setItem(LLAVE, aviso.version)
    } catch {
      /* incognito: volvera a salir, y no pasa nada */
    }
  }, [aviso.version])

  useEffect(() => {
    if (aviso.donde === 'portada' && ruta !== '/') return
    try {
      if (localStorage.getItem(LLAVE) === aviso.version) return
    } catch {
      /* sin localStorage lo mostramos igual */
    }
    const t = setTimeout(() => setMontado(true), Math.max(0, aviso.retrasoSeg) * 1000)
    return () => clearTimeout(t)
  }, [aviso.donde, aviso.version, aviso.retrasoSeg, ruta])

  useEffect(() => {
    if (montado) ref.current?.showModal()
  }, [montado])

  if (!montado) return null

  return (
    <dialog
      ref={ref}
      className="aviso"
      aria-labelledby="aviso-titulo"
      onClose={recordar}
      /* Clic en el fondo: el propio <dialog> es el area que rodea al contenido. */
      onClick={(e) => e.target === ref.current && ref.current?.close()}
    >
      <div className="aviso__caja">
        <button
          className="aviso__x"
          type="button"
          onClick={() => ref.current?.close()}
          aria-label="Cerrar el aviso"
        >
          <Icono nombre="equis" grosor={2} />
        </button>

        {aviso.imagen && (
          <figure className="aviso__foto">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={aviso.imagen.src}
              alt={aviso.imagen.alt}
              width={aviso.imagen.width}
              height={aviso.imagen.height}
            />
          </figure>
        )}

        <div className="aviso__cuerpo">
          {aviso.etiqueta && <span className="aviso__et">{aviso.etiqueta}</span>}
          <h2 id="aviso-titulo">{aviso.titulo}</h2>
          <p>{aviso.mensaje}</p>
          {aviso.precio && <p className="aviso__precio">{aviso.precio}</p>}

          <div className="aviso__acciones">
            {aviso.botonTexto && aviso.botonEnlace && (
              <Link
                className="btn btn--cat"
                href={aviso.botonEnlace}
                onClick={() => ref.current?.close()}
              >
                {aviso.botonTexto}
                <Icono nombre="flecha" grosor={1.8} />
              </Link>
            )}
            <button className="btn btn--linea" type="button" onClick={() => ref.current?.close()}>
              {aviso.botonTexto ? 'Ahora no' : 'Entendido'}
            </button>
          </div>
        </div>
      </div>
    </dialog>
  )
}
