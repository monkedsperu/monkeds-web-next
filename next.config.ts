import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import { execFileSync } from 'child_process'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

/**
 * La version que sale en el pie: `v143 · 24f6fba`.
 *
 * El numero es la cuenta de commits de la rama. Sube sola con cada commit,
 * no hay que acordarse de nada y nunca baja. El hash de al lado dice de
 * que commit exacto es el sitio que se esta viendo, que es lo que hace
 * falta cuando algo va mal: `git show 24f6fba` y ya sabes que lleva.
 *
 * No es semver a proposito. Semver sirve para avisar a terceros de que
 * algo rompe la compatibilidad, y aqui no hay terceros: hay un taller y un
 * servidor. Lo que hace falta es saber si el servidor tiene lo ultimo, y
 * para eso un numero que crece es suficiente.
 *
 * Se calcula al compilar y queda incrustado en el HTML: en el servidor no
 * se ejecuta git en cada visita. Si no hay git (un contenedor sin el
 * repositorio), cae a la version de package.json.
 */
function version(): string {
  const git = (...args: string[]) =>
    execFileSync('git', args, { cwd: dirname, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  try {
    return `v${git('rev-list', '--count', 'HEAD')} · ${git('rev-parse', '--short', 'HEAD')}`
  } catch {
    return 'v0'
  }
}

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_VERSION: version() },
  // En desarrollo Next rechaza las peticiones que llegan con otro Host. Al
  // abrir el sitio por un tunel para enseñarlo, el Host es el del tunel.
  allowedDevOrigins: ['*.trycloudflare.com', '*.ngrok-free.app', '*.loca.lt'],
  images: {
    localPatterns: [
      {
        pathname: '/api/media/file/**',
      },
    ],
  },
  async headers() {
    return [
      {
        /*
         * Las cuatro cabeceras que no cuestan nada y que no habia ninguna.
         *
         * HSTS: que el navegador no vuelva a intentar http nunca mas. Los
         * navegadores la ignoran cuando llega por http, asi que en local no
         * molesta. Un anyo, con los subdominios dentro.
         *
         * nosniff: que no adivine el tipo de un archivo subido por el
         * panel. Sin esto, un archivo con el mimetype equivocado puede
         * acabar ejecutandose como HTML.
         *
         * Referrer-Policy: al salir del sitio no se manda la ruta
         * completa. Importa porque hay rutas con token dentro
         * (/cotizacion/ABCD1234): sin esto, un clic a un enlace externo
         * desde esa pagina le regala el codigo del cliente a la otra web.
         *
         * SAMEORIGIN y no DENY: DENY rompe la vista previa del panel el
         * dia que se active.
         *
         * CSP no esta: el panel de Payload necesita 'unsafe-inline' y
         * afinarla bien es un trabajo aparte. Mejor ninguna que una mal
         * puesta que haya que desactivar con prisa.
         */
        source: '/:ruta*',
        headers: [
          { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        ],
      },
      {
        // Las fotos salen por la API de Payload, que no manda cache alguna:
        // cada visita se las volvia a bajar enteras y ningun CDN las guardaba.
        // El nombre del archivo lleva el tamano, y Payload le cuelga la fecha
        // de modificacion como parametro, asi que la URL cambia cuando cambia
        // la imagen: se pueden marcar inmutables sin miedo a servir una vieja.
        source: '/api/media/file/:ruta*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, s-maxage=31536000, immutable' },
        ],
      },
    ]
  },

  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
