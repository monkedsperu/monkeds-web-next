import type { Precio } from '@/payload-types'

// La regla llega a 60 porque la base se suma por encima del personaje:
// una 1/4 con diorama pasa de los 50 cm.
export const ALTO_MAX = 60
export const MARCAS = [60, 50, 40, 30, 20, 10, 0]

/**
 * Alto del plinto, en cm.
 *
 * La escala mide SOLO el personaje, de la planta del pie a la cabeza: una
 * 1/6 son ~30 cm de figura. La base va debajo y suma: del 4% de una peana
 * lisa al 22% de un diorama, proporcional al tamano de la pieza.
 */
export function altoBaseCm(altoFiguraCm: number, recargo: number) {
  const r = Math.min(Math.max(recargo, 0), 90)
  return Math.round(altoFiguraCm * (0.04 + (r / 90) * 0.18))
}

export type EstadoCotizacion = {
  /** Que parte del trabajo se encarga. */
  servicio?: 'completo' | 'impresion' | 'pintado'
  personajes: number
  escala: number
  base: string
  acabado: string
  extras: string[]
  piezasExtra: number
  envio: string
}

/** Cálculo puro, sin DOM: lo prueba tests/cotizador.check.mjs. */
export function calcular(precios: Precio, c: EstadoCotizacion) {
  const escalas = precios.escalas ?? []
  const esc = escalas[c.escala] ?? escalas[0]
  const base = (precios.bases ?? []).find((b) => b.clave === c.base) ?? { nombre: '—', recargo: 0 }
  const acabado = (precios.acabados ?? []).find((a) => a.clave === c.acabado) ?? { nombre: '—', factor: 1 }
  const envio = (precios.envios ?? []).find((e) => e.clave === c.envio) ?? { nombre: '—', precio: 0 }

  const factorExtra = precios.factorPersonajeExtra ?? 0.8
  const figuras = (esc?.precioBase ?? 0) * (1 + (c.personajes - 1) * factorExtra)
  const escenario = figuras * ((base.recargo ?? 0) / 100)

  /*
   * Que parte del precio se cobra.
   *
   * El precio de catalogo es la pieza entera. Quien solo quiere el bulto
   * impreso no paga el pintado, y quien trae su figura no paga la
   * impresion: cada uno paga su parte, con los porcentajes de Precios de
   * referencia.
   *
   * Y el nivel de acabado solo multiplica si alguien va a pintar: en un
   * encargo de solo impresion no significa nada.
   */
  // Sin decir nada, la pieza entera: es lo que pedia todo el mundo antes
  // de que se pudiera elegir, y lo que mas se pide.
  const servicio = c.servicio ?? 'completo'
  const pinta = servicio !== 'impresion'
  const parte =
    servicio === 'impresion'
      ? (precios.pctSoloImpresion ?? 45) / 100
      : servicio === 'pintado'
        ? (precios.pctSoloPintado ?? 55) / 100
        : 1
  const conAcabado = (figuras + escenario) * parte * (pinta ? (acabado.factor ?? 1) : 1)
  const intercambiables = c.piezasExtra * (precios.piezaIntercambiable ?? 0)
  /*
   * Los extras son trabajo de acabado -luces, cupula, peana especial- y
   * no se hacen en un encargo de solo impresion. No basta con no
   * enseñarlos: si alguien elige extras y luego cambia a impresion, el
   * precio no puede seguir cobrandolos.
   */
  const extras = pinta
    ? c.extras.reduce(
        (s, k) => s + ((precios.extras ?? []).find((e) => e.clave === k)?.precio ?? 0),
        0,
      )
    : 0

  const trabajo = conAcabado + intercambiables + extras
  const costoEnvio = envio.precio ?? 0
  const total = trabajo + costoEnvio

  const altoFigura = esc?.alturaAprox ?? 30
  const altoBase = altoBaseCm(altoFigura, base.recargo ?? 0)

  const margen = (precios.margenEstimado ?? 8) / 100
  const pctAdelanto = total > (precios.umbralAdelanto30 ?? 1000) ? 30 : 50
  // Medio trabajo, menos semanas: imprimir sin pintar o pintar algo que
  // ya esta impreso se entrega antes, y prometerlo tarde no ayuda a nadie.
  const semanas =
    (servicio === 'completo' ? 3 : 2) +
    (c.personajes - 1) +
    (pinta ? (c.acabado === 'premium' ? 2 : c.acabado === 'medio' ? 1 : 0) : 0) +
    (c.base === 'diorama' ? 2 : c.base === 'escenario' ? 1 : 0)

  return {
    servicio,
    /** Lo que se cobra de la pieza, ya con su parte aplicada. */
    parte,
    esc,
    altoFigura,
    altoBase,
    altoTotal: altoFigura + altoBase,
    base,
    acabado,
    envio,
    figuras,
    escenario,
    intercambiables,
    extras,
    trabajo,
    costoEnvio,
    total,
    desde: trabajo * (1 - margen) + costoEnvio,
    hasta: trabajo * (1 + margen) + costoEnvio,
    pctAdelanto,
    adelanto: (total * pctAdelanto) / 100,
    semanas,
  }
}
