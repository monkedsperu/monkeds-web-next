'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Icono } from './Iconos'

const ENLACES = [
  { href: '/servicios', t: 'Servicios' },
  { href: '/catalogo', t: 'Catálogo' },
  { href: '/cotizar', t: 'Arma tu pedido' },
  { href: '/nosotros', t: 'Nosotros' },
]

export function Barra({ logo }: { logo?: string | null }) {
  const [oscuro, setOscuro] = useState(false)
  const [listo, setListo] = useState(false)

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
    setOscuro(esOscuro)
    setListo(true)
  }, [])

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
            <Link key={e.href} href={e.href}>
              {e.t}
            </Link>
          ))}
        </nav>

        <div className="barra__acciones">
          <Link className="iconobtn" href="/mi-cuenta">
            <Icono nombre="usuario" grosor={1.8} />
            <span className="iconobtn__txt">Mi cuenta</span>
          </Link>
          <button
            className="iconobtn iconobtn--solo"
            type="button"
            onClick={alternar}
            aria-label={oscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          >
            {/* Antes de leer la preferencia no pintamos icono, para no parpadear al revés. */}
            {listo ? <Icono nombre={oscuro ? 'sol' : 'luna'} grosor={1.8} /> : <span style={{ width: '1.15em', height: '1.15em', display: 'block' }} />}
          </button>
        </div>
      </div>
    </header>
  )
}
