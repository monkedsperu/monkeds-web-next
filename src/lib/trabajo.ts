import type { Trabajo } from './costeo'

/**
 * Que parte del trabajo se hace, y que implica.
 */

/** Lo que pidio por la web, traducido a que se va a hacer. */
export function trabajoDesdeServicio(servicio: string | null | undefined): Trabajo {
  if (servicio === 'impresion') return 'impresion'
  if (servicio === 'pintado') return 'pintado'
  return 'completo'
}

export const haceImpresion = (t: Trabajo) => t !== 'pintado'
export const hacePintado = (t: Trabajo) => t !== 'impresion'

/**
 * Los puntos de "que incluye" que aplican a este encargo.
 *
 * Prometerle a alguien que trae su figura ya impresa que le vamos a
 * imprimir es, en el mejor de los casos, confuso; y lo contrario, con
 * alguien que pinta el mismo, es prometer un trabajo que no se hara.
 */
export function incluyeSegunTrabajo<T extends { cuando?: string | null }>(
  puntos: T[] | null | undefined,
  trabajo: Trabajo,
): T[] {
  return (puntos ?? []).filter((p) => {
    if (p.cuando === 'impresion') return haceImpresion(trabajo)
    if (p.cuando === 'pintado') return hacePintado(trabajo)
    return true
  })
}
