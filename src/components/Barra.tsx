'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { Icono } from './Iconos'

const ENLACES = [
  { href: '/servicios', t: 'Servicios' },
  { href: '/catalogo', t: 'Catálogo' },
  { href: '/modelos', t: 'Modelos 3D' },
  { href: '/cotizar', t: 'Arma tu pedido' },
  { href: '/nosotros', t: 'Nosotros' },
]

export function Barra({ logo, wa }: { logo?: string | null; wa?: string }) {
  const [oscuro, setOscuro] = useState(false)
  const [listo, setListo] = useState(false)
  const [abierto, setAbierto] = useState(false)
  const ruta = usePathname()

  useEffect(() => {
    const guardado = (() => {
      try {
        return localStorage.getItem('monkeds-tema')
      } catch {
        return null
      }
    })()
    const prefiere = window.matchMedia('(prefers-color-scheme: dark)').matches
    const esOscuro = guardado ? guardado === 'oscuro' : prefiere
    document.documentElement.dataset.tema = esOscuro ? 'oscuro' : 'claro'
    // El tema real no se sabe hasta estar en el navegador: el servidor no ve
    // ni localStorage ni prefers-color-scheme. El render en cascada es el
    // precio de sincronizar el boton con lo que ya pinto el script del head.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOscuro(esOscuro)
    setListo(true)
  }, [])

  // Al navegar se cierra solo; con el menu abierto no se desplaza el fondo.
  // La ruta la cambia el router, que es un sistema externo: cerrar el menu
  // cuando cambia es sincronizar con el, no estado derivado.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setAbierto(false), [ruta])
  useEffect(() => {
    if (!abierto) return
    const alTeclear = (e: KeyboardEvent) => e.key === 'Escape' && setAbierto(false)
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', alTeclear)
    return () => {
      document.body.style.overflow = ''
      document.removeEventListener('keydown', alTeclear)
    }
  }, [abierto])

  function alternar() {
    const siguiente = !oscuro
    setOscuro(siguiente)
    document.documentElement.dataset.tema = siguiente ? 'oscuro' : 'claro'
    try {
      localStorage.setItem('monkeds-tema', siguiente ? 'oscuro' : 'claro')
    } catch {
      /* modo incógnito: el tema simplemente no se recuerda */
    }
  }

  return (
    <header className="barra">
      <div className="contenedor barra__fila">
        <Link href="/" aria-label="Monkeds, inicio">
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="barra__logo" src={logo} alt="Monkeds" />
          ) : (
            <span style={{ fontWeight: 900, letterSpacing: '-.04em', fontSize: '1.3rem' }}>
              MONKEDS
            </span>
          )}
        </Link>

        <nav className="barra__nav">
          {ENLACES.map((e) => (
            <Link key={e.href} href={e.href} aria-current={ruta === e.href ? 'page' : undefined}>
              {e.t}
            </Link>
          ))}
        </nav>

        <div className="barra__acciones">
          <button
            className="iconobtn iconobtn--solo"
            type="button"
            onClick={alternar}
            aria-label={oscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          >
            {/* Antes de leer la preferencia no pintamos icono, para no parpadear al revés. */}
            {listo ? (
              <Icono nombre={oscuro ? 'sol' : 'luna'} grosor={1.8} />
            ) : (
              <span style={{ width: '1.15em', height: '1.15em', display: 'block' }} />
            )}
          </button>
          <button
            className="iconobtn iconobtn--solo iconobtn--menu"
            type="button"
            onClick={() => setAbierto((v) => !v)}
            aria-expanded={abierto}
            aria-controls="menu-movil"
            aria-label={abierto ? 'Cerrar el menú' : 'Abrir el menú'}
          >
            <Icono nombre={abierto ? 'equis' : 'menu'} grosor={2} />
          </button>
        </div>
      </div>

      <div id="menu-movil" className="menuM" data-abierto={abierto}>
        <nav className="menuM__nav">
          {ENLACES.map((e) => (
            <Link key={e.href} href={e.href} aria-current={ruta === e.href ? 'page' : undefined}>
              <span>{e.t}</span>
              <Icono nombre="flecha" grosor={1.6} />
            </Link>
          ))}
        </nav>
        {wa && (
          <a className="btn btn--wa" href={wa} target="_blank" rel="noopener noreferrer">
            <Icono nombre="whatsapp" grosor={1.8} />
            Escribir por WhatsApp
          </a>
        )}
      </div>
    </header>
  )
}
