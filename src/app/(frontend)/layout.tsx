import React from 'react'
import type { Metadata } from 'next'
import './styles.css'
import { Barra } from '@/components/Barra'
import { Pie } from '@/components/Pie'
import { getConfiguracion } from '@/lib/datos'
import { imagen } from '@/lib/formato'

export async function generateMetadata(): Promise<Metadata> {
  const c = await getConfiguracion()
  const titulo = `${c.marca} — ${c.tagline}`
  const og = imagen(c.ogImagen, 'full')
  return {
    title: { default: titulo, template: `%s · ${c.marca}` },
    description: c.descripcionCorta ?? undefined,
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'),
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
  const config = await getConfiguracion()
  // El SVG vive en /public: pasarlo por el procesador de imagenes lo rasterizaria.
  const logo = (typeof config.logo === 'object' && config.logo?.url) || '/logo.svg'

  return (
    <html lang="es">
      <head>
        <script dangerouslySetInnerHTML={{ __html: SIN_PARPADEO }} />
      </head>
      <body>
        <Barra logo={logo} />
        <main>{children}</main>
        <Pie config={config} />
      </body>
    </html>
  )
}
