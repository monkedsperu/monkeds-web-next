import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

const nextConfig: NextConfig = {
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
