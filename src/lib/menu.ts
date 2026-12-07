import type { Configuracion } from '@/payload-types'

/**
 * El menú del sitio, en un solo sitio.
 *
 * Lo usan la barra de arriba, el desplegable del móvil y el pie, para que
 * apagar una sección desde el panel la apague en los tres. `campo` es la
 * casilla de Configuración → Menú que la enciende.
 */
export const ENLACES = [
  { href: '/servicios', t: 'Servicios', campo: 'menuServicios' },
  { href: '/catalogo', t: 'Catálogo', campo: 'menuCatalogo' },
  { href: '/modelos', t: 'Modelos 3D', campo: 'menuModelos' },
  { href: '/cotizar', t: 'Arma tu pedido', campo: 'menuCotizar' },
  { href: '/nosotros', t: 'Nosotros', campo: 'menuNosotros' },
  { href: '/seguimiento', t: 'Ver mi pedido', campo: 'menuSeguimiento' },
] as const satisfies readonly { href: string; t: string; campo: keyof Configuracion }[]

export type Enlace = { href: string; t: string }

/** Enciende todo lo que no esté expresamente apagado: un campo vacío en la
 *  base (por ejemplo, el día que se añade uno nuevo) no esconde nada. */
const encendido = (config: Configuracion, campo: keyof Configuracion) => config[campo] !== false

/** Los enlaces del menú que están encendidos. */
export function menuVisible(config: Configuracion): Enlace[] {
  return ENLACES.filter((e) => encendido(config, e.campo)).map(({ href, t }) => ({ href, t }))
}

/**
 * ¿Hay que esconder este enlace del pie?
 *
 * El pie tiene enlaces más finos que el menú: /catalogo?filtro=oferta,
 * /servicios#pintado. Apagar "Servicios" tiene que llevarse por delante
 * todos sus anclas, o el pie queda enlazando a una sección que ya no está
 * en el menú.
 */
export function enlaceOculto(config: Configuracion, href: string): boolean {
  return ENLACES.some(
    (e) =>
      !encendido(config, e.campo) &&
      (href === e.href || href.startsWith(`${e.href}?`) || href.startsWith(`${e.href}#`)),
  )
}
