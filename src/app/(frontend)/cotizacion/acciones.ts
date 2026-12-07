'use server'

import { headers } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { claveDeBusqueda } from '@/lib/codigo'
import { payloadCliente } from '@/lib/datos'
import { ipDe, pasaLimite } from '@/lib/puerta'

/**
 * El cliente acepta su cotización desde la propia página.
 *
 * Antes la única forma de aceptar era escribir por WhatsApp, y el estado
 * de la cotización se marcaba a mano: la lista del panel decía que seguían
 * esperando respuesta cotizaciones que ya estaban cerradas. Con esto el
 * taller sabe cuáles cerraron sin preguntar, y de paso sale gratis la tasa
 * de conversión.
 *
 * El token hace de credencial: solo puede aceptar quien tiene el enlace.
 * Pasa por el límite por IP igual que todo lo público.
 *
 * Se acepta desde 'borrador' y desde 'enviada', porque tener el enlace ya
 * significa que se mandó, y marcarlo como enviada en el panel es un paso
 * que se olvida. Una rechazada no se puede resucitar desde fuera.
 */
export type Aceptacion = { ok: true } | { error: string } | null

export async function aceptarCotizacion(
  _previo: Aceptacion,
  formulario: FormData,
): Promise<Aceptacion> {
  const clave = claveDeBusqueda(String(formulario.get('token') ?? ''))
  if (!clave) return { error: 'Enlace no válido.' }

  const payload = await payloadCliente()
  if (!(await pasaLimite(payload, 'aceptar', ipDe(await headers())))) {
    return { error: 'Demasiados envíos seguidos. Escríbenos por WhatsApp.' }
  }

  const { docs } = await payload.find({
    collection: 'cotizaciones',
    where: { token: { equals: clave } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
    select: { estado: true },
  })
  const cotizacion = docs[0]
  if (!cotizacion) return { error: 'No encontramos esta cotización.' }

  // Ya aceptada: contestar que sí en lugar de un error. El cliente que
  // pulsa dos veces no ha hecho nada mal.
  if (cotizacion.estado === 'aceptada') return { ok: true }
  if (cotizacion.estado !== 'enviada' && cotizacion.estado !== 'borrador') {
    return { error: 'Esta cotización ya no está activa. Escríbenos y la revisamos.' }
  }

  await payload.update({
    collection: 'cotizaciones',
    id: cotizacion.id,
    data: { estado: 'aceptada', aceptadaEl: new Date().toISOString() },
    overrideAccess: true,
  })
  revalidatePath(`/cotizacion/${clave}`)

  return { ok: true }
}
