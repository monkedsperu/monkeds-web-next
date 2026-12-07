import 'server-only'
import type { Payload } from 'payload'

/**
 * Los filtros que atraviesa cualquier envío público: honeypot, límite por IP
 * y Turnstile. Están aquí y no dentro de una ruta porque el día que exista
 * el registro de la tienda de STL tiene que pasar por los mismos tres.
 */

export const LIMITE_POR_HORA = 5

/**
 * Cuántas veces se puede preguntar por un código en una hora.
 *
 * Más alto que el de los formularios porque aquí el cliente legítimo se
 * equivoca al teclear, y más bajo de lo que haría falta para adivinar: un
 * código son 32^8 combinaciones, así que a diez intentos por hora el
 * ataque tarda del orden de mil millones de años. Lo corto del código se
 * sostiene sobre este número.
 */
export const LIMITE_BUSQUEDA = 10

/**
 * La IP de quien envía, mirando primero las cabeceras del proxy.
 *
 * Acepta la petición entera o solo sus cabeceras: una ruta de API tiene lo
 * primero y una acción de servidor, que no recibe Request, lo segundo.
 */
export function ipDe(origen: Request | Headers) {
  const h = origen instanceof Headers ? origen : origen.headers
  return (
    h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || 'desconocida'
  )
}

/** Un campo que solo rellena un bot: el formulario lo tiene oculto. */
export function esTrampa(cuerpo: Record<string, unknown>) {
  return typeof cuerpo.web === 'string' && cuerpo.web.length > 0
}

/**
 * Cuántos envíos lleva esta IP en la última hora, y anota el de ahora.
 *
 * De paso borra los vencidos, que es más barato que una tarea aparte: la
 * tabla nunca crece más allá de lo que entró en los últimos sesenta minutos.
 */
export async function pasaLimite(
  payload: Payload,
  ruta: string,
  ip: string,
  limite = LIMITE_POR_HORA,
) {
  const clave = `${ruta}:${ip}`
  const hace1h = new Date(Date.now() - 60 * 60 * 1000).toISOString()

  await payload.delete({
    collection: 'intentos',
    where: { createdAt: { less_than: hace1h } },
    overrideAccess: true,
  })

  const { totalDocs } = await payload.count({
    collection: 'intentos',
    where: { clave: { equals: clave }, createdAt: { greater_than: hace1h } },
    overrideAccess: true,
  })
  if (totalDocs >= limite) return false

  await payload.create({ collection: 'intentos', data: { clave }, overrideAccess: true })
  return true
}

/**
 * Verifica el captcha contra Cloudflare.
 *
 * Sin clave configurada no bloquea en desarrollo, porque si no no se puede
 * probar el formulario en local. En producción es al revés: sin clave
 * rechaza. Dejarlo abierto en producción es exactamente el agujero por el
 * que entraron los bots la vez pasada, y un fallo de configuración no se
 * puede saldar dejando la puerta abierta.
 */
export async function pasaCaptcha(token: unknown, ip: string) {
  const secreto = process.env.TURNSTILE_SECRET_KEY
  if (!secreto) {
    if (process.env.NODE_ENV === 'production') {
      console.error(
        'TURNSTILE_SECRET_KEY no está configurada: se rechaza el envío. ' +
          'Saca las claves en https://dash.cloudflare.com/?to=/:account/turnstile',
      )
      return false
    }
    return true
  }
  if (typeof token !== 'string' || token.length === 0) return false

  try {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ secret: secreto, response: token, remoteip: ip }),
    })
    const data = (await r.json()) as { success?: boolean }
    return data.success === true
  } catch {
    return false
  }
}
