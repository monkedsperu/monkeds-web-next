import 'server-only'
import { cache } from 'react'
import { getPayload, type Where } from 'payload'
import config from '@payload-config'
import type {
  Aviso,
  Configuracion,
  Modelo,
  Pagina,
  Pieza,
  Portada,
  Precio,
  Resena,
} from '@/payload-types'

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

export const getPortada = cache(async (): Promise<Portada> => {
  const payload = await payloadCliente()
  return payload.findGlobal({ slug: 'portada', depth: 2 })
})

/**
 * Las reseñas publicadas, para la portada.
 *
 * Solo las que el taller marco como publicadas: nacen apagadas y se
 * encienden a mano. `cache` porque la portada es estatica y esto se
 * invalida desde el hook de la coleccion, no en cada visita.
 */
export const getResenas = cache(async (cuantas = 6): Promise<Resena[]> => {
  const payload = await payloadCliente()
  const res = await payload.find({
    collection: 'resenas',
    where: { publicada: { equals: true } },
    sort: '-createdAt',
    limit: cuantas,
    depth: 0,
  })
  return res.docs
})

/**
 * La reseña de un pedido, si ya la dejo.
 *
 * La pagina de seguimiento la necesita para no volver a pedirle lo que
 * ya dio: sin esto, el cliente que reseño vuelve a su enlace, ve otra vez
 * "¿Como quedo?" y al enviar se lleva un error. Se la enseñamos.
 */
export async function getResenaDePedido(pedido: number): Promise<Resena | null> {
  const payload = await payloadCliente()
  const res = await payload.find({
    collection: 'resenas',
    where: { pedido: { equals: pedido } },
    limit: 1,
    depth: 0,
  })
  return res.docs[0] ?? null
}

export const getPrecios = cache(async (): Promise<Precio> => {
  const payload = await payloadCliente()
  return payload.findGlobal({ slug: 'precios', depth: 0 })
})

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
  /** Texto libre: busca en el titulo, el personaje y la obra. */
  busca?: string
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

  /*
   * Buscar por texto. Con veintisiete piezas los chips bastaban; el que
   * entra buscando "Hellboy" y tiene que pasar paginas se va.
   *
   * Los tres campos donde puede estar lo que escribio: el titulo, el
   * personaje y la obra. `contains` no distingue mayusculas en Postgres
   * (Payload lo traduce a ILIKE), asi que no hay que normalizar nada.
   */
  const busca = filtro.busca?.trim()
  if (busca) {
    where.or = [
      { titulo: { contains: busca } },
      { personaje: { contains: busca } },
      { obra: { contains: busca } },
    ]
  }

  return payload.find({
    collection: 'piezas',
    where,
    depth: 1,
    limit: filtro.limite ?? 12,
    page: filtro.pagina ?? 1,
    /*
     * El desempate importa. `destacada` es un booleano: con dos piezas
     * destacadas y veinticinco sin destacar, las veinticinco empatan, y
     * Postgres no promete ningun orden entre filas empatadas. La misma
     * pieza podia salir en la pagina 1 y en la 2, u omitirse. Con la
     * fecha de alta como segundo criterio el orden es estable y ademas
     * se entiende: lo nuevo primero.
     */
    sort: ['-destacada', '-createdAt'],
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
    sort: ['-destacada', '-createdAt'],
  })
  return res.docs
}

/** Cuántas piezas hay de cada filtro, para los contadores de los chips. */
export const getConteos = cache(async () => {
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
})

/**
 * Los slugs publicados, para prerenderizar las fichas en el build.
 *
 * Sin esto, cada ficha de pieza se renderizaba en cada visita: Next no
 * prerenderiza una ruta con parametro si no sabe que valores existen.
 * Con la lista, las veintisiete fichas salen del build como HTML y lo que
 * las cambia es el hook de la coleccion.
 *
 * Una pieza creada despues del build no se queda fuera: Next la renderiza
 * en la primera visita y la guarda.
 */
export async function getSlugsPiezas(): Promise<string[]> {
  const payload = await payloadCliente()
  const res = await payload.find({
    collection: 'piezas',
    where: { _status: { equals: 'published' } },
    depth: 0,
    limit: 500,
    select: { slug: true },
  })
  return res.docs.map((d) => d.slug).filter((s): s is string => Boolean(s))
}

/**
 * Cuantos pidieron aviso por esta pieza.
 *
 * Sale en la ficha, y es la unica prueba social que se puede dar de algo
 * que todavia no existe: "tres personas la estan esperando" dice mas que
 * cualquier adjetivo, y de paso empuja al cuarto.
 *
 * Se cuenta, no se traen las filas: en la pagina publica no tiene que
 * aparecer de quien son esos numeros.
 */
export async function getEsperando(pieza: number): Promise<number> {
  const payload = await payloadCliente()
  const { totalDocs } = await payload.count({
    collection: 'interesados',
    where: { pieza: { equals: pieza } },
    overrideAccess: true,
  })
  return totalDocs
}

/** Lo mismo para los modelos 3D activos. */
export async function getSlugsModelos(): Promise<string[]> {
  const payload = await payloadCliente()
  const res = await payload.find({
    collection: 'modelos',
    where: { activo: { equals: true } },
    depth: 0,
    limit: 500,
    select: { slug: true },
  })
  return res.docs.map((d) => d.slug).filter((s): s is string => Boolean(s))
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

/** Cotización por token, para la página pública y para el buscador. */
export async function getCotizacionPorToken(token: string) {
  const payload = await payloadCliente()
  const res = await payload.find({
    collection: 'cotizaciones',
    where: { token: { equals: token } },
    depth: 1,
    limit: 1,
    overrideAccess: true, // la colección está cerrada; el token es la credencial
    select: { token: true },
  })
  return res.docs[0] ?? null
}

/**
 * A dónde lleva un código que escribió un cliente, o null si no es de nadie.
 *
 * Un solo campo en la web para los dos papeles que le mandamos: el del
 * pedido y el de la cotización. Preguntar por los dos cuesta una consulta
 * más y evita el "no encontrado" de quien escribió bien su código pero en
 * la caja que no era.
 *
 * Quien llame a esto tiene que haber pasado antes por el límite por IP:
 * es la única pantalla del sitio que dice si un código existe, así que
 * sin freno sería el oráculo con el que adivinarlos a fuerza de intentos.
 */
export async function rutaDelCodigo(clave: string): Promise<string | null> {
  const pedido = await getPedidoPorToken(clave)
  if (pedido) return `/seguimiento/${clave}`
  const cotizacion = await getCotizacionPorToken(clave)
  if (cotizacion) return `/cotizacion/${clave}`
  return null
}
