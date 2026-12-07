'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { claveDeBusqueda, LARGO_CODIGO } from '@/lib/codigo'
import { getPedidoPorToken, payloadCliente, rutaDelCodigo } from '@/lib/datos'
import { esTrampa, ipDe, LIMITE_BUSQUEDA, pasaLimite } from '@/lib/puerta'

/**
 * Buscar un pedido o una cotización por su código.
 *
 * Es la única pantalla del sitio que dice si un código existe, así que
 * pasa por el mismo límite por IP que los formularios: sin freno, esta
 * caja sería justamente el oráculo con el que se adivinan los códigos a
 * fuerza de intentos. Diez por hora.
 *
 * Lo que no tiene forma de código no llega a tocar la base.
 */
export type Resultado = { error: string } | null

export async function buscarPedido(_previo: Resultado, formulario: FormData): Promise<Resultado> {
  const escrito = String(formulario.get('codigo') ?? '')

  const clave = claveDeBusqueda(escrito)
  if (!clave) {
    return {
      error: `El código son ${LARGO_CODIGO} caracteres, como 7F3K-2QXR. Si lo que tienes es un número de pedido (MK-0004), ese no sirve para entrar: escríbenos y te mandamos el tuyo.`,
    }
  }

  const ip = ipDe(await headers())
  const payload = await payloadCliente()
  if (!(await pasaLimite(payload, 'buscar-pedido', ip, LIMITE_BUSQUEDA))) {
    return { error: 'Demasiados intentos seguidos. Prueba en un rato o escríbenos por WhatsApp.' }
  }

  const ruta = await rutaDelCodigo(clave)
  if (!ruta) {
    return {
      error:
        'No encontramos nada con ese código. Revisa que esté completo; si sigue sin salir, escríbenos por WhatsApp y lo vemos.',
    }
  }

  redirect(ruta)
}

/**
 * La reseña que deja el cliente desde su enlace, con la pieza ya en casa.
 *
 * No es un formulario abierto: para llegar aquí hace falta el código de un
 * pedido que exista y esté entregado, o sea haber comprado. Eso es lo que
 * hace que no se pueda sembrar reseñas, ni propias ni de la competencia.
 *
 * Pasa los mismos filtros que el resto de lo que entra de la calle:
 * honeypot, límite por IP, y nace sin publicar para que la leas antes.
 */
export type Gracias = { error?: string; gracias?: boolean } | null

/** Lo que cabe en una reseña. Más que esto es otra cosa. */
const LARGO_TEXTO = 1500

export async function dejarResena(_previo: Gracias, formulario: FormData): Promise<Gracias> {
  // Honeypot: un campo oculto que solo rellena un bot. Le decimos que bien.
  if (esTrampa(Object.fromEntries(formulario))) return { gracias: true }

  const clave = claveDeBusqueda(String(formulario.get('token') ?? ''))
  if (!clave) return { error: 'No reconocemos ese pedido.' }

  const estrellas = Math.round(Number(formulario.get('estrellas')))
  if (!Number.isFinite(estrellas) || estrellas < 1 || estrellas > 5) {
    return { error: 'Elige de una a cinco estrellas.' }
  }

  /* Texto de la calle: fuera los caracteres de control, y a lo que cabe.
     Los acentos y las eñes se quedan, que es media lengua. */
  const texto = String(formulario.get('texto') ?? '')
    .replace(/[^\P{C}\n]/gu, '')
    .trim()
    .slice(0, LARGO_TEXTO)

  const ip = ipDe(await headers())
  const payload = await payloadCliente()
  if (!(await pasaLimite(payload, 'resena', ip))) {
    return { error: 'Demasiados envíos seguidos. Prueba en un rato.' }
  }

  const pedido = await getPedidoPorToken(clave)
  if (!pedido) return { error: 'No reconocemos ese pedido.' }
  if (pedido.estado !== 'entregado') {
    return { error: 'Podrás dejarla cuando tengas tu pieza en la mano.' }
  }

  /* Una por pedido. Sin esto, el mismo enlace sirve para llenar la
     portada de reseñas, y el enlace lo tiene cualquiera a quien se lo
     reenvíen. */
  const ya = await payload.find({
    collection: 'resenas',
    where: { pedido: { equals: pedido.id } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  if (ya.totalDocs > 0) {
    return { error: 'Ya dejaste tu reseña de este pedido. Gracias por eso.' }
  }

  await payload.create({
    collection: 'resenas',
    // La colección tiene `create` cerrado: esta acción es la que valida.
    overrideAccess: true,
    data: {
      cliente: pedido.clienteNombre ?? 'Cliente',
      estrellas,
      texto: texto || undefined,
      queEncargo: pedido.items?.[0]?.descripcion ?? undefined,
      pedido: pedido.id,
      // Nace sin publicar, a propósito: la lees tú antes de que salga.
      publicada: false,
    },
  })

  return { gracias: true }
}
