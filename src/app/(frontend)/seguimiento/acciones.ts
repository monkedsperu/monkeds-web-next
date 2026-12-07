'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { claveDeBusqueda, LARGO_CODIGO } from '@/lib/codigo'
import { payloadCliente, rutaDelCodigo } from '@/lib/datos'
import { ipDe, LIMITE_BUSQUEDA, pasaLimite } from '@/lib/puerta'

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
