import type { MetadataRoute } from 'next'

/**
 * Este archivo va en src/app y no en src/app/(frontend) como el sitemap:
 * dentro de un grupo de rutas Next no lo reconoce y /robots.txt devuelve
 * 404, sin avisar en el build. El sitemap sí funciona dentro del grupo.
 */

const BASE = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://monkeds.com').replace(/\/$/, '')

/**
 * Fuera del indice lo que no es publico o no sirve de nada en Google: el
 * panel, la API y el seguimiento, cuya URL lleva el token del pedido y no
 * debe terminar en un buscador.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin', '/api/', '/seguimiento/'],
      },
    ],
    sitemap: `${BASE}/sitemap.xml`,
    host: BASE,
  }
}
