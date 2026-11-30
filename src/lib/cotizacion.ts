import type { Precio } from '@/payload-types'

export const ALTO_MAX = 50 // cm que mide la regla del medidor
export const MARCAS = [50, 40, 30, 20, 10, 0]

export type EstadoCotizacion = {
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
  const conAcabado = (figuras + escenario) * (acabado.factor ?? 1)
  const intercambiables = c.piezasExtra * (precios.piezaIntercambiable ?? 0)
  const extras = c.extras.reduce(
    (s, k) => s + ((precios.extras ?? []).find((e) => e.clave === k)?.precio ?? 0),
    0,
  )

  const trabajo = conAcabado + intercambiables + extras
  const costoEnvio = envio.precio ?? 0
  const total = trabajo + costoEnvio

  const margen = (precios.margenEstimado ?? 8) / 100
  const pctAdelanto = total > (precios.umbralAdelanto30 ?? 1000) ? 30 : 50
  const semanas =
    3 +
    (c.personajes - 1) +
    (c.acabado === 'premium' ? 2 : c.acabado === 'medio' ? 1 : 0) +
    (c.base === 'diorama' ? 2 : c.base === 'escenario' ? 1 : 0)

  return {
    esc,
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
