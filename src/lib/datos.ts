import 'server-only'
import { cache } from 'react'
import { getPayload, type Where } from 'payload'
import config from '@payload-config'
import type { Aviso, Configuracion, Modelo, Pagina, Pieza, Portada, Precio } from '@/payload-types'

export const payloadCliente = () => getPayload({ config })

/**
 * Config del sitio con valores por defecto, para que la web no se caiga si
 * falta algo.
 *
 * Va envuelta en `cache`: la piden la maqueta, la pagina y el cierre de
 * WhatsApp, y sin esto eran tres consultas identicas por visita. React la
 * resuelve una vez y reparte el resultado dentro de la misma peticion.
 */
export const getConfiguracion = cache(async (): Promise<Configuracion> => {
  const payload = await payloadCliente()
  return payload.findGlobal({ slug: 'configuracion', depth: 1 })
})

/**
 * El aviso encendido, si hay alguno.
 *
 * Encendido solo puede haber uno (lo fuerza un hook de la coleccion), asi
 * que esto trae una fila o ninguna. Si esta dentro de sus fechas se decide
 * fuera, en `vigente`: es una comparacion de dias, y en SQL eso obliga a
 * pelearse con la zona horaria para algo que en JavaScript son tres lineas
 * y se puede probar.
 *
 * Depth 2: un aviso de pieza trae dentro la pieza y, dentro de ella, su
 * portada.
 */
export async function getAviso(): Promise<Aviso | null> {
  const payload = await payloadCliente()
  const res = await payload.find({
    collection: 'aviso',
    where: { activo: { equals: true } },
    depth: 2,
    limit: 1,
  })
  return res.docs[0] ?? null
}

export async function getPortada(): Promise<Portada> {
  const payload = await payloadCliente()
  return payload.findGlobal({ slug: 'portada', depth: 2 })
}

export async function getPrecios(): Promise<Precio> {
  const payload = await payloadCliente()
  return payload.findGlobal({ slug: 'precios', depth: 0 })
}

/** Una pagina de texto del panel: quienes somos, terminos, FAQ... */
export async function getPagina(slug: string): Promise<Pagina | null> {
  const payload = await payloadCliente()
  const res = await payload.find({
    collection: 'paginas',
    where: { slug: { equals: slug }, _status: { equals: 'published' } },
    depth: 0,
    limit: 1,
  })
  return res.docs[0] ?? null
}

/** Los slugs publicados, para prerenderizar las rutas en el build. */
export async function getSlugsPaginas(): Promise<string[]> {
  const payload = await payloadCliente()
  const res = await payload.find({
    collection: 'paginas',
    where: { _status: { equals: 'published' } },
    depth: 0,
    limit: 100,
    select: { slug: true },
  })
  return res.docs.map((d) => d.slug)
}

type FiltroCatalogo = {
  tipo?: string
  escala?: string
  disponibilidad?: 'stock' | 'encargo'
  oferta?: boolean
  limite?: number
  pagina?: number
}

export async function getPiezas(filtro: FiltroCatalogo = {}) {
  const payload = await payloadCliente()
  const where: Where = { _status: { equals: 'published' } }

  if (filtro.tipo) where.tipo = { equals: filtro.tipo }
  if (filtro.escala) where.escala = { equals: filtro.escala }
  if (filtro.disponibilidad === 'stock') where.modoVenta = { equals: 'stock' }
  if (filtro.disponibilidad === 'encargo') where.modoVenta = { not_equals: 'stock' }
  if (filtro.oferta) where.precioAntes = { greater_than: 0 }

  return payload.find({
    collection: 'piezas',
    where,
    depth: 1,
    limit: filtro.limite ?? 12,
    page: filtro.pagina ?? 1,
    sort: '-destacada',
  })
}

export async function getPieza(slug: string): Promise<Pieza | null> {
  const payload = await payloadCliente()
  const res = await payload.find({
    collection: 'piezas',
    where: { slug: { equals: slug }, _status: { equals: 'published' } },
    depth: 2,
    limit: 1,
  })
  return res.docs[0] ?? null
}

export async function getDestacadas(limite = 8) {
  const payload = await payloadCliente()
  const res = await payload.find({
    collection: 'piezas',
    where: { _status: { equals: 'published' } },
    depth: 1,
    limit: limite,
    sort: '-destacada',
  })
  return res.docs
}

/** Cuántas piezas hay de cada filtro, para los contadores de los chips. */
export async function getConteos() {
  const payload = await payloadCliente()
  const base = { _status: { equals: 'published' } }
  const contar = async (extra: Record<string, unknown> = {}) =>
    (await payload.count({ collection: 'piezas', where: { ...base, ...extra } })).totalDocs

  const [todas, stock, encargo, oferta, figura, busto, diorama] = await Promise.all([
    contar(),
    contar({ modoVenta: { equals: 'stock' } }),
    contar({ modoVenta: { not_equals: 'stock' } }),
    contar({ precioAntes: { greater_than: 0 } }),
    contar({ tipo: { equals: 'figura' } }),
    contar({ tipo: { equals: 'busto' } }),
    contar({ tipo: { equals: 'diorama' } }),
  ])
  return { todas, stock, encargo, oferta, figura, busto, diorama }
}

/** Modelos 3D a la venta. El público solo ve los activos. */
export async function getModelos(limite = 24): Promise<Modelo[]> {
  const payload = await payloadCliente()
  const res = await payload.find({
    collection: 'modelos',
    where: { activo: { equals: true } },
    depth: 1,
    limit: limite,
    sort: '-createdAt',
  })
  return res.docs
}

export async function getModelo(slug: string): Promise<Modelo | null> {
  const payload = await payloadCliente()
  const res = await payload.find({
    collection: 'modelos',
    where: { slug: { equals: slug }, activo: { equals: true } },
    depth: 2,
    limit: 1,
  })
  return res.docs[0] ?? null
}

/** Pedido por token, para la página pública de seguimiento. */
export async function getPedidoPorToken(token: string) {
  const payload = await payloadCliente()
  const res = await payload.find({
    collection: 'pedidos',
    where: { token: { equals: token } },
    depth: 2,
    limit: 1,
    overrideAccess: true, // la colección está cerrada; el token es la credencial
  })
  return res.docs[0] ?? null
}

/**
 * La URL publica de esta visita, leida de la peticion.
 *
 * Los enlaces que viajan dentro de un mensaje de WhatsApp tienen que
 * apuntar a donde el visitante esta mirando el sitio. Si fuera una variable
 * de entorno, un tunel de demostracion mandaria al cliente enlaces a
 * localhost. Aqui sale del Host de verdad, sea localhost, el tunel o
 * monkeds.com, y no hay nada que configurar al desplegar.
 */
export async function getUrlSitio(): Promise<string> {
  const { headers } = await import('next/headers')
  const h = await headers()
  const host = h.get('host')
  if (!host) return process.env.NEXT_PUBLIC_SITE_URL ?? 'https://monkeds.com'
  const local = /^(localhost|127\.0\.0\.1|\[::1\])(:|$)/.test(host)
  const protocolo = h.get('x-forwarded-proto') ?? (local ? 'http' : 'https')
  return `${protocolo}://${host}`
}
