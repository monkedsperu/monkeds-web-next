import React from 'react'
import type { Metadata } from 'next'
import './styles.css'
import { Barra } from '@/components/Barra'
import { Pie } from '@/components/Pie'
import { getAviso, getConfiguracion } from '@/lib/datos'
import { imagen } from '@/lib/formato'
import { SALUDO_GENERAL, waLink } from '@/lib/whatsapp'
import { Icono } from '@/components/Iconos'
import { AvisoEmergente } from '@/components/AvisoEmergente'
import { menuVisible } from '@/lib/menu'
import { datosAviso, vigente } from '@/lib/aviso'
import { GUARDAR_ORIGEN } from '@/lib/origen'

export async function generateMetadata(): Promise<Metadata> {
  const c = await getConfiguracion()
  const titulo = `${c.marca} — ${c.tagline}`
  const og = imagen(c.ogImagen, 'full')
  return {
    title: { default: titulo, template: `%s · ${c.marca}` },
    description: c.descripcionCorta ?? undefined,
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'),
    // Relativo: cada ruta hereda su propia canonica. Evita que /catalogo y
    // /catalogo?filtro=oferta cuenten como dos paginas distintas.
    alternates: { canonical: './' },
    openGraph: {
      title: titulo,
      description: c.descripcionCorta ?? undefined,
      locale: 'es_PE',
      type: 'website',
      images: og ? [{ url: og.src, width: og.width, height: og.height }] : undefined,
    },
  }
}

/* Lee el tema antes de pintar, para que no haya un fogonazo blanco en modo oscuro. */
const SIN_PARPADEO = `
try {
  var g = localStorage.getItem('monkeds-tema');
  var o = g ? g === 'oscuro' : matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.dataset.tema = o ? 'oscuro' : 'claro';
} catch (e) {}
`

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [config, aviso] = await Promise.all([getConfiguracion(), getAviso()])
  // El SVG vive en /public: pasarlo por el procesador de imagenes lo rasterizaria.
  const logo = (typeof config.logo === 'object' && config.logo?.url) || '/logo.svg'
  const wa = waLink(config.whatsapp, SALUDO_GENERAL)

  return (
    /* El script de abajo pone data-tema antes de que React hidrate, asi que el
       atributo nunca va a coincidir con el HTML del servidor: es a proposito, y
       suppressHydrationWarning es la forma oficial de decirselo a React. */
    <html lang="es" suppressHydrationWarning>
      <head>
        {/* Los antivirus (Kaspersky, entre otros) inyectan su propio <script> al
            principio del <head>, y React termina comparando el nuestro contra el
            suyo. El contenido es una constante: no hay nada que verificar aqui. */}
        <script suppressHydrationWarning dangerouslySetInnerHTML={{ __html: SIN_PARPADEO }} />
        {/* Anota de donde llego la visita en su primera pagina, que es la
            unica que conoce el referrer y los parametros de campaña. Lo lee
            el formulario de cotizacion. Ver src/lib/origen.ts. */}
        <script suppressHydrationWarning dangerouslySetInnerHTML={{ __html: GUARDAR_ORIGEN }} />
      </head>
      <body>
        <a className="saltar" href="#principal">
          Saltar al contenido
        </a>
        <Barra logo={logo} wa={wa} enlaces={menuVisible(config)} />
        <main id="principal">{children}</main>
        <Pie config={config} />
        {aviso && vigente(aviso) && <AvisoEmergente aviso={datosAviso(aviso)} />}
        <a
          className="flota"
          href={wa}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Escribir a Monkeds por WhatsApp"
        >
          <Icono nombre="whatsapp" grosor={1.8} />
          <span className="flota__txt">Escríbenos</span>
        </a>

        {/* Analitica de Cloudflare: visitas, paginas mas vistas y de donde
            viene la gente. Sin cookies, asi que no hace falta banner de
            consentimiento. Si no hay token configurado, no se carga nada. */}
        {process.env.NEXT_PUBLIC_CF_ANALYTICS_TOKEN && (
          <script
            defer
            src="https://static.cloudflareinsights.com/beacon.min.js"
            data-cf-beacon={JSON.stringify({
              token: process.env.NEXT_PUBLIC_CF_ANALYTICS_TOKEN,
            })}
          />
        )}
      </body>
    </html>
  )
}
