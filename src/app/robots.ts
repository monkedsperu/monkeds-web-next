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
        /*
         * `/api/media/` tiene que quedar permitido aunque `/api/` no lo
         * este.
         *
         * Facebook y Twitter respetan el robots.txt al bajar la imagen de
         * vista previa, y la del sitio sale de /api/media/file/...: con
         * /api/ bloqueado a secas, compartir monkeds.com daba un enlace
         * sin foto. Los dos buscadores hacen caso a la regla mas
         * especifica, asi que este `allow` gana sobre el `disallow` de
         * abajo.
         */
        allow: ['/', '/api/media/'],
        /*
         * Las tres rutas con token van fuera del indice. Llevan ya su
         * `noindex` en la metadata; esto es el segundo cerrojo, para que
         * ni se pidan.
         */
        disallow: ['/admin', '/api/', '/seguimiento/', '/cotizacion/', '/presupuesto/'],
      },
    ],
    sitemap: `${BASE}/sitemap.xml`,
    host: BASE,
  }
}
