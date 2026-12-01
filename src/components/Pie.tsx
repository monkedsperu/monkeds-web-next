import Link from 'next/link'
import { Icono } from './Iconos'
import { waLink } from '@/lib/whatsapp'
import type { Configuracion } from '@/payload-types'

const COLUMNAS = [
  {
    titulo: 'Tienda',
    enlaces: [
      { href: '/catalogo', t: 'Catálogo' },
      { href: '/catalogo?filtro=stock', t: 'Listo para enviar' },
      { href: '/catalogo?filtro=oferta', t: 'En oferta' },
      { href: '/modelos', t: 'Modelos 3D (STL)' },
      { href: '/cotizar', t: 'Arma tu pedido' },
    ],
  },
  {
    titulo: 'Servicios',
    enlaces: [
      { href: '/servicios#figura', t: 'Figura de colección' },
      { href: '/servicios#impresion', t: 'Impresión 3D' },
      { href: '/servicios#pintado', t: 'Pintado profesional' },
      { href: '/servicios#modelado', t: 'Modelado 3D' },
      { href: '/servicios#clases', t: 'Clases y mentoría' },
    ],
  },
  {
    titulo: 'Cuenta y empresa',
    enlaces: [
      { href: '/mi-cuenta', t: 'Iniciar sesión' },
      { href: '/mi-cuenta', t: 'Mis pedidos y descargas' },
      { href: '/nosotros', t: 'Quiénes somos' },
      { href: '/legal/preguntas-frecuentes', t: 'Preguntas frecuentes' },
      { href: '/legal/terminos', t: 'Términos y condiciones' },
      { href: '/legal/privacidad', t: 'Políticas de privacidad' },
      { href: '/legal/cambios-devoluciones', t: 'Cambios y devoluciones' },
    ],
  },
]

export function Pie({ config }: { config: Configuracion }) {
  const logo = (typeof config.logo === 'object' && config.logo?.url) || '/logo.svg'
  const redes = [
    { ico: 'instagram', n: 'Instagram', u: config.instagram },
    { ico: 'tiktok', n: 'TikTok', u: config.tiktok },
    { ico: 'facebook', n: 'Facebook', u: config.facebook },
    { ico: 'cults', n: 'Cults3D', u: config.cults3d },
  ].filter((r) => !!r.u)

  return (
    <footer className="pie">
      <div className="contenedor">
        <div className="pie__top">
          <div className="pie__marca">
            {logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="pie__logo" src={logo} alt={config.marca} />
            ) : (
              <span style={{ fontWeight: 900, fontSize: '1.5rem', letterSpacing: '-.04em' }}>
                {config.marca.toUpperCase()}
              </span>
            )}
            <p className="pie__tag">
              Figuras de colección en resina, impresas y pintadas a mano en Perú.
              {config.razonSocial ? ` Marca de ${config.razonSocial}.` : ''}
            </p>
            <div className="redes">
              {redes.map((r) => (
                <a
                  key={r.n}
                  className="red"
                  href={r.u as string}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={r.n}
                >
                  <Icono nombre={r.ico} />
                </a>
              ))}
              <a
                className="red red--wa"
                href={waLink(config.whatsapp, '¡Hola Monkeds!')}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp"
              >
                <Icono nombre="whatsapp" />
              </a>
            </div>
          </div>

          {COLUMNAS.map((c) => (
            <nav className="pie__col" key={c.titulo}>
              <span className="pie__h">{c.titulo}</span>
              {c.enlaces.map((e) => (
                <Link key={e.t} href={e.href}>
                  {e.t}
                </Link>
              ))}
            </nav>
          ))}
        </div>

        <div className="pie__bajo">
          <span>
            © {new Date().getFullYear()} {config.marca}
            {config.razonSocial ? ` — ${config.razonSocial}` : ''}
            {config.ruc ? ` · RUC ${config.ruc}` : ''}
          </span>
          <Link className="reclamaciones" href="/legal/libro-de-reclamaciones">
            <Icono nombre="libro" grosor={1.8} />
            Libro de reclamaciones
          </Link>
        </div>
      </div>
    </footer>
  )
}
