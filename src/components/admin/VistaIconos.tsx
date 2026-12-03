'use client'

/**
 * El selector de vista de los listados del panel, como el "Ver" del
 * explorador de Windows: iconos muy grandes, grandes, medianos, pequeños
 * o lista.
 *
 * No reemplaza el listado de Payload, solo lo marca: pone data-vista en
 * <html> y el CSS de app/(payload)/custom.scss reacomoda la tabla en una
 * cuadrícula. Así se conservan el buscador, los filtros, el orden, la
 * selección múltiple y la paginación, que es lo que se perdería con una
 * vista propia.
 *
 * Se engancha desde la colección con admin.components.beforeListTable.
 */

import { useEffect, useSyncExternalStore } from 'react'

const VISTAS = [
  { id: 'xl', t: 'Iconos muy grandes', p: 1 },
  { id: 'lg', t: 'Iconos grandes', p: 2 },
  { id: 'md', t: 'Iconos medianos', p: 3 },
  { id: 'sm', t: 'Iconos pequeños', p: 4 },
  { id: 'lista', t: 'Lista', p: 0 },
] as const

type Vista = (typeof VISTAS)[number]['id']

const CLAVE = 'monkeds:vista-listado'
const EVENTO = 'monkeds:vista-cambio'
const esVista = (v: unknown): v is Vista => VISTAS.some((x) => x.id === v)

/**
 * La elección vive en localStorage, no en el estado de React.
 *
 * Con useState había que leerla en un efecto y llamar a setState, que
 * provoca un render en cascada y además es lo que marca el linter. Como
 * fuente externa se lee directo, el servidor pinta 'lista' y el cliente
 * corrige en el primer render. De paso, si hay dos pestañas del panel
 * abiertas, las dos se enteran del cambio.
 */
const almacen = {
  leer(): Vista {
    try {
      const v = localStorage.getItem(CLAVE)
      return esVista(v) ? v : 'lista'
    } catch {
      return 'lista' // modo privado o almacenamiento bloqueado
    }
  },
  enServidor(): Vista {
    return 'lista'
  },
  escuchar(avisar: () => void) {
    window.addEventListener(EVENTO, avisar)
    window.addEventListener('storage', avisar)
    return () => {
      window.removeEventListener(EVENTO, avisar)
      window.removeEventListener('storage', avisar)
    }
  },
  guardar(v: Vista) {
    try {
      localStorage.setItem(CLAVE, v)
    } catch {
      /* no se pudo recordar; la vista igual cambia en esta pantalla */
    }
    window.dispatchEvent(new Event(EVENTO))
  },
}

/** Cuadrícula de p×p cuadritos, o renglones si p es 0. */
function Icono({ p }: { p: number }) {
  if (p === 0) {
    return (
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
        {[2, 6, 10, 14].map((y) => (
          <rect key={y} x="1" y={y - 0.75} width="14" height="1.5" fill="currentColor" />
        ))}
      </svg>
    )
  }
  const hueco = 1.6
  const lado = (14 - hueco * (p - 1)) / p
  const celdas = []
  for (let f = 0; f < p; f++) {
    for (let c = 0; c < p; c++) {
      celdas.push(
        <rect
          key={`${f}-${c}`}
          x={1 + c * (lado + hueco)}
          y={1 + f * (lado + hueco)}
          width={lado}
          height={lado}
          rx={Math.min(1, lado / 4)}
          fill="currentColor"
        />,
      )
    }
  }
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      {celdas}
    </svg>
  )
}

export function VistaIconos() {
  const vista = useSyncExternalStore(almacen.escuchar, almacen.leer, almacen.enServidor)

  // El atributo se limpia al salir del listado, para no teñir otras pantallas.
  useEffect(() => {
    const raiz = document.documentElement
    if (vista === 'lista') raiz.removeAttribute('data-vista')
    else raiz.setAttribute('data-vista', vista)
    return () => raiz.removeAttribute('data-vista')
  }, [vista])

  return (
    <div className="mk-vista">
      <span className="mk-vista__r">Ver</span>
      {VISTAS.map((v) => (
        <button
          key={v.id}
          type="button"
          title={v.t}
          aria-label={v.t}
          aria-pressed={vista === v.id}
          className={`mk-vista__b${vista === v.id ? ' mk-vista__b--on' : ''}`}
          onClick={() => almacen.guardar(v.id)}
        >
          <Icono p={v.p} />
        </button>
      ))}
    </div>
  )
}

export default VistaIconos
