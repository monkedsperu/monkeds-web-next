import { soles } from './formato'
import type { Pieza } from '@/payload-types'

/** Arma el enlace con el mensaje ya escrito. Nunca un saludo genérico. */
export function waLink(numero: string, texto: string) {
  const limpio = (numero || '').replace(/\D/g, '')
  return `https://wa.me/${limpio}?text=${encodeURIComponent(texto)}`
}

export const SALUDO_GENERAL = 'Hola Monkeds, quiero una figura a pedido. El personaje es:'

export function mensajePieza(p: Pieza, sitio: string) {
  const partes = [p.obra, p.escala && p.escala !== 'otra' ? `escala ${p.escala}` : null]
    .filter(Boolean)
    .join(', ')
  const precio = p.precio
    ? `${p.modoVenta === 'stock' ? '' : 'desde '}${soles(p.precio)}`
    : 'precio a consultar'
  return (
    `Hola Monkeds, me interesa ${p.titulo}${partes ? ` (${partes})` : ''} — ${precio}.\n` +
    `${sitio}/pieza/${p.slug}`
  )
}

export function mensajeServicio(nombre: string) {
  return `Hola Monkeds, quiero cotizar el servicio de ${nombre}. Les cuento:`
}
