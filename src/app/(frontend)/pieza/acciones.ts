'use server'

import { headers } from 'next/headers'
import { payloadCliente } from '@/lib/datos'
import { esTrampa, ipDe, pasaCaptcha, pasaLimite } from '@/lib/puerta'
import { claveNumero } from '@/lib/clientes'

/**
 * "Avísame cuando la hagas."
 *
 * El que entra a una pieza por encargo y no se decide hoy se iba sin dejar
 * rastro. Esto le deja levantar la mano con un dato y sin registrarse, y a
 * nosotros nos deja saber qué personaje tiene cola antes de invertir las
 * horas en prepararlo.
 *
 * Es la cuarta puerta de escritura pública del sitio, así que pasa los
 * mismos tres filtros que las otras tres: honeypot, límite por IP y
 * Turnstile. Aquí el captcha no es opcional como en la reseña, porque la
 * reseña exige el código de un pedido entregado —una credencial— y esto no
 * exige nada: es un formulario abierto, que es justo lo que los bots
 * barren.
 */

export type Apuntado = { error?: string; listo?: boolean } | null

const LARGO_NOMBRE = 80

export async function avisame(_previo: Apuntado, formulario: FormData): Promise<Apuntado> {
  // 1. Honeypot. Le decimos que todo bien para no enseñarle nada.
  if (esTrampa(Object.fromEntries(formulario))) return { listo: true }

  const pieza = Math.round(Number(formulario.get('pieza')))
  if (!Number.isFinite(pieza) || pieza <= 0) return { error: 'No reconocemos esa pieza.' }

  /* Solo dígitos, como en el formulario de cotización: el mismo número
     escrito de tres formas tiene que quedar guardado de una. */
  const whatsapp = String(formulario.get('whatsapp') ?? '').replace(/\D/g, '')
  if (whatsapp.length < 9 || whatsapp.length > 15) {
    return { error: 'Revisa tu número de WhatsApp.' }
  }

  const nombre = String(formulario.get('nombre') ?? '')
    .replace(/[^\P{C}]/gu, '')
    .trim()
    .slice(0, LARGO_NOMBRE)

  const ip = ipDe(await headers())
  const payload = await payloadCliente()

  // 2. Límite por IP.
  if (!(await pasaLimite(payload, 'avisame', ip))) {
    return { error: 'Demasiados envíos seguidos. Escríbenos por WhatsApp.' }
  }

  // 3. Turnstile.
  if (!(await pasaCaptcha(formulario.get('captcha'), ip))) {
    return { error: 'No pudimos verificar que seas una persona.' }
  }

  /* La pieza tiene que existir y estar publicada. Sin esto, el id que
     llega del navegador apuntaría a cualquier fila, incluida una pieza en
     borrador que todavía no se enseña. */
  const existe = await payload.count({
    collection: 'piezas',
    where: { id: { equals: pieza }, _status: { equals: 'published' } },
    overrideAccess: true,
  })
  if (existe.totalDocs === 0) return { error: 'No reconocemos esa pieza.' }

  /* Uno por pieza y por persona.
   *
   * Quien pulsa dos veces, o vuelve a la semana porque no se acuerda, no
   * puede contar como dos personas esperando: ese número es el que decide
   * si se abre una tirada, y una lista inflada hace imprimir ocho figuras
   * para cuatro clientes. Se responde que sí, porque desde fuera es
   * verdad: está apuntado.
   *
   * Se compara por los nueve dígitos finales y no por la cadena entera:
   * "+51 955 111 222" y "955111222" son la misma persona, y comparando
   * texto se cuelan como dos. Es la misma regla que agrupa a los clientes
   * en el tablero, y está en `clientes.ts` para que no haya dos ideas
   * distintas de qué es un número repetido.
   *
   * Se guarda el número completo, no la clave: wa.me necesita el prefijo
   * del país para abrir la conversación.
   */
  const clave = claveNumero(whatsapp)
  const ya = await payload.count({
    collection: 'interesados',
    where: { pieza: { equals: pieza }, whatsapp: { contains: clave ?? whatsapp } },
    overrideAccess: true,
  })
  if (ya.totalDocs > 0) return { listo: true }

  await payload.create({
    collection: 'interesados',
    // La colección tiene `create` cerrado: esta acción es la que valida.
    overrideAccess: true,
    data: {
      pieza,
      whatsapp,
      nombre: nombre || undefined,
      avisado: false,
      notasInternas: `Pedido desde la web. IP ${ip}.`,
    },
  })

  return { listo: true }
}
