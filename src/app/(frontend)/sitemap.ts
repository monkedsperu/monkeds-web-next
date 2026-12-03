import type { MetadataRoute } from 'next'
import { getPayload } from 'payload'
import config from '@payload-config'

/**
 * El mapa del sitio, sacado de la base: las piezas publicadas, los modelos
 * activos y las paginas de texto. Lo que no se puede indexar (el panel, mi
 * cuenta, el seguimiento por token) no aparece aqui ni en robots.ts.
 */
const BASE = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://monkeds.com').replace(/\/$/, '')

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const payload = await getPayload({ config })

  const [piezas, modelos, paginas] = await Promise.all([
    payload.find({
      collection: 'piezas',
      where: { _status: { equals: 'published' } },
      limit: 500,
      depth: 0,
      select: { slug: true, updatedAt: true },
    }),
    payload.find({
      collection: 'modelos',
      where: { activo: { equals: true } },
      limit: 500,
      depth: 0,
      select: { slug: true, updatedAt: true },
    }),
    payload.find({
      collection: 'paginas',
      where: { _status: { equals: 'published' } },
      limit: 100,
      depth: 0,
      select: { slug: true, updatedAt: true },
    }),
  ])

  const fijas: MetadataRoute.Sitemap = [
    { url: `${BASE}/`, changeFrequency: 'weekly', priority: 1 },
    { url: `${BASE}/catalogo`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${BASE}/servicios`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${BASE}/cotizar`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${BASE}/modelos`, changeFrequency: 'weekly', priority: 0.6 },
  ]

  return [
    ...fijas,
    ...piezas.docs.map((p) => ({
      url: `${BASE}/pieza/${p.slug}`,
      lastModified: p.updatedAt ? new Date(p.updatedAt) : undefined,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
    ...modelos.docs.map((m) => ({
      url: `${BASE}/modelo/${m.slug}`,
      lastModified: m.updatedAt ? new Date(m.updatedAt) : undefined,
      changeFrequency: 'monthly' as const,
      priority: 0.5,
    })),
    ...paginas.docs.map((p) => ({
      url: p.slug === 'nosotros' ? `${BASE}/nosotros` : `${BASE}/legal/${p.slug}`,
      lastModified: p.updatedAt ? new Date(p.updatedAt) : undefined,
      changeFrequency: 'yearly' as const,
      priority: p.slug === 'nosotros' ? 0.7 : 0.3,
    })),
  ]
}
