/**
 * Las cuentas del calculador de escalas.
 *
 * Responde a las dos preguntas que salen todos los días en el taller:
 * cuánto mide esta figura en cada escala, y por cuánto hay que escalar un
 * STL que ya tengo para pasarlo de una escala a otra.
 *
 * Aparte del componente a propósito: son multiplicaciones, y en un archivo
 * suelto se pueden comprobar sin abrir el panel.
 */

export type FilaEscala = {
  /** El divisor: 6 es 1:6. */
  escala: number
  /** Lo que mediría la figura, en centímetros. */
  alturaCm: number
  /** A cuánto hay que escalar el STL en el laminador, en por ciento. */
  porcentaje: number
  /** Cuánta resina gastaría respecto a la de ahora: 1 es la misma. */
  volumen: number
}

const r = (n: number, decimales: number) => {
  const f = 10 ** decimales
  return Math.round(n * f) / f
}

/**
 * "1:4, 6, 1/7, basura, 8" -> [4, 6, 7, 8]
 *
 * Acepta cómo lo escriba cada uno. Un divisor de cero o negativo no es una
 * escala, y repetirla no añade una fila: la lista la teclea una persona.
 */
export function parsearEscalas(texto: string | null | undefined): number[] {
  const numeros = (texto ?? '')
    .split(/[,;\n]/)
    .map((trozo) => {
      // De "1:6" o "1/6" interesa el segundo numero; de "6", el unico.
      const partes = trozo.split(/[:/]/).map((x) => Number(x.trim().replace(',', '.')))
      const n = partes.length > 1 ? partes[1] : partes[0]
      return Number.isFinite(n) && n > 0 ? n : null
    })
    .filter((n): n is number => n !== null)

  return [...new Set(numeros)].sort((a, b) => a - b)
}

/**
 * Cuanto mide el personaje de verdad, deducido de lo que mide el STL.
 *
 * Muchas veces no se sabe cuanto mide el personaje, pero si lo que mide el
 * archivo que se compro: 24 cm en 1:6 significa que el personaje son 144.
 * Asi se puede entrar por donde se tenga el dato.
 */
export function alturaRealDesdeSTL(alturaSTLcm: number, escalaOrigen: number): number {
  if (!Number.isFinite(alturaSTLcm) || alturaSTLcm <= 0) return 0
  if (!Number.isFinite(escalaOrigen) || escalaOrigen <= 0) return 0
  return r(alturaSTLcm * escalaOrigen, 1)
}

/**
 * La tabla: una fila por escala.
 *
 * `alturaRealCm` es cuánto mide el personaje de verdad (un humano adulto,
 * 175-180). `escalaOrigen` es la escala del STL que ya tienes; si no tienes
 * ninguno todavía, el porcentaje simplemente no te sirve y la altura sí.
 */
export function tablaEscalas(
  alturaRealCm: number,
  escalaOrigen: number,
  escalas: number[],
): FilaEscala[] {
  const altura = Number.isFinite(alturaRealCm) && alturaRealCm > 0 ? alturaRealCm : 0
  const origen = Number.isFinite(escalaOrigen) && escalaOrigen > 0 ? escalaOrigen : 0

  return escalas
    .filter((e) => Number.isFinite(e) && e > 0)
    .map((escala) => {
      const porcentaje = origen ? (origen / escala) * 100 : 0
      return {
        escala,
        alturaCm: r(altura / escala, 1),
        porcentaje: r(porcentaje, 2),
        // El volumen va al cubo: bajar a la mitad de alto no gasta la mitad
        // de resina, gasta la octava parte. Es la diferencia entre cobrar
        // bien una pieza chica y regalarla.
        volumen: r((porcentaje / 100) ** 3, 3),
      }
    })
}
