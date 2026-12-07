import Link from 'next/link'
import { enlaceOculto } from '@/lib/menu'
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
    titulo: 'La empresa',
    enlaces: [
      { href: '/nosotros', t: 'Quiénes somos' },
      { href: '/seguimiento', t: 'Ver mi pedido' },
      { href: '/legal/preguntas-frecuentes', t: 'Preguntas frecuentes' },
      { href: '/legal/terminos', t: 'Términos y condiciones' },
      { href: '/legal/privacidad', t: 'Políticas de privacidad' },
      { href: '/legal/cambios-devoluciones', t: 'Cambios y devoluciones' },
    ],
  },
]

export function Pie({ config }: { config: Configuracion }) {
  const logo = (typeof config.logo === 'object' && config.logo?.url) || '/logo.svg'
  // WhatsApp va dentro de la lista, no suelto detras: asi el orden se cambia
  // moviendo una linea. Cada una lleva su clase para pintarse de su color al
  // pasar el mouse. La que no este configurada no sale.
  const redes = [
    { ico: 'instagram', n: 'Instagram', u: config.instagram, c: 'red--ig' },
    { ico: 'tiktok', n: 'TikTok', u: config.tiktok, c: 'red--tt' },
    { ico: 'facebook', n: 'Facebook', u: config.facebook, c: 'red--fb' },
    { ico: 'whatsapp', n: 'WhatsApp', u: waLink(config.whatsapp, '¡Hola Monkeds!'), c: 'red--wa' },
    { ico: 'cults', n: 'Cults3D', u: config.cults3d, c: 'red--c3' },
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
                  className={`red ${r.c}`}
                  href={r.u as string}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={r.n}
                >
                  <Icono nombre={r.ico} />
                </a>
              ))}
            </div>
          </div>

          {COLUMNAS.map((c) => {
            // Lo que se apaga en Configuracion -> Menu se apaga tambien aqui:
            // un pie que enlaza a una seccion retirada del menu es peor que
            // no tener pie.
            const enlaces = c.enlaces.filter((e) => !enlaceOculto(config, e.href))
            if (enlaces.length === 0) return null
            return (
              <nav className="pie__col" key={c.titulo}>
                <span className="pie__h">{c.titulo}</span>
                {enlaces.map((e) => (
                  <Link key={e.t} href={e.href}>
                    {e.t}
                  </Link>
                ))}
              </nav>
            )
          })}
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
          {/* La version del sitio. El numero sube con cada commit y el hash
              dice de que commit exacto es lo que se esta viendo: cuando algo
              se ve raro, esto es lo primero que hay que preguntar. */}
          <span className="pie__version" title="Versión de la aplicación">
            {process.env.NEXT_PUBLIC_VERSION}
          </span>
        </div>
      </div>
    </footer>
  )
}
