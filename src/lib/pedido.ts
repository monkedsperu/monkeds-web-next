import { ETAPAS_SEGUIMIENTO } from '@/collections/Pedidos'

export type EtapaVista = { valor: string; texto: string }

/** Las ocho etapas, sin el numero de orden que lleva la etiqueta del panel. */
export const ETAPAS: EtapaVista[] = ETAPAS_SEGUIMIENTO.map((e) => ({
  valor: e.value,
  texto: e.label.replace(/^\d+\.\s*/, ''),
}))

/**
 * Las etapas que recorre un pedido concreto.
 *
 * No todas las piezas pasan por todas: una impresa de un STL que ya existía
 * no se modela. Antes la línea las enseñaba todas y marcaba como hechas las
 * anteriores a la actual, así que al cliente le salía un "En modelado" con
 * su palomita verde y nada debajo, que es decirle que se hizo un trabajo
 * que no se hizo.
 *
 * Sin etapas elegidas salen todas: así los pedidos de antes de este campo
 * siguen viéndose igual, y un pedido nuevo tampoco empieza con la línea
 * vacía si el admin no toca nada.
 *
 * La etapa en la que está el pedido se cuela siempre aunque se hubiera
 * desmarcado, o la línea se quedaría sin punto actual y el cliente no
 * sabría dónde está su pieza.
 */
export function etapasDe(pedido: {
  etapas?: string[] | null
  estado: string
}): EtapaVista[] {
  if (!pedido.etapas?.length) return ETAPAS
  const elegidas = new Set(pedido.etapas)
  return ETAPAS.filter((e) => elegidas.has(e.valor) || e.valor === pedido.estado)
}
