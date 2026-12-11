/**
 * Lo que te deja cada hora de tu propia mano.
 *
 * El tablero ya dice cuanto entro y cuanto margen hay. Lo que no dice es
 * cual de los dos trabajos que hiciste el mes pasado valio la pena, y esa
 * es la unica pregunta que cambia a que le dices si.
 *
 * El cuello de botella del taller no es la resina ni la impresora: son tus
 * horas. La impresora da unas cien horas por semana y tus manos veinticinco,
 * asi que cada trabajo compite por lo mismo. Ordenar por el total premia a
 * la pieza grande que te comio tres semanas; ordenar por soles la hora dice
 * la verdad.
 *
 * Lo que queda se calcula igual que la ganancia de `tablero.ts`: se le
 * quitan el coste de produccion y los impuestos, porque el IGV y la renta
 * se cobran al cliente y se le entregan a SUNAT. Contarlos como tuyos es la
 * forma mas facil de creerse mas rico de lo que uno es. Si las dos pantallas
 * usaran definiciones distintas de "lo que queda" se contradirian, y un
 * tablero que se contradice deja de mirarse.
 *
 * Solo cuentan los entregados: el trabajo ya esta hecho y el dinero ya
 * entro, asi que no hay nada que estimar.
 */

export type TrabajoRinde = {
  id: number
  /** Como se lee en la lista: "MK-0004 · Ana". */
  etiqueta: string
  /** Que era, para reconocerlo de un vistazo. */
  pieza: string
  estado: string
  /** Del presupuesto: chica, mediana o grande. */
  tamano?: string | null
  /** Del presupuesto: la pieza entera, solo impresion o solo pintado. */
  trabajo?: string | null
  /** Tus horas, ya multiplicadas por las unidades del encargo. */
  horasMano: number
  total?: number | null
  /** Lo que costo hacerla. Sin presupuesto detras, no se sabe. */
  coste?: number | null
  igv?: number | null
  renta?: number | null
}

export const TRABAJOS: Record<string, string> = {
  completo: 'La pieza entera',
  impresion: 'Solo impresión',
  pintado: 'Solo pintado',
}

export const TAMANOS: Record<string, string> = {
  chica: 'Chica',
  mediana: 'Mediana',
  grande: 'Grande',
}

export type FilaRinde = {
  id: number
  etiqueta: string
  pieza: string
  /** "La pieza entera · Grande", o lo que se sepa de los dos. */
  que: string
  horasMano: number
  /** Lo que quedo despues del coste y de los impuestos. */
  quedo: number
  /** Soles por hora de mano. */
  porHora: number
}

const r2 = (n: number) => Math.round(n * 100) / 100

/** "La pieza entera · Grande", sin separadores sueltos cuando falta uno. */
export function queFue(trabajo?: string | null, tamano?: string | null): string {
  const partes = [
    trabajo ? (TRABAJOS[trabajo] ?? trabajo) : null,
    tamano ? (TAMANOS[tamano] ?? tamano) : null,
  ].filter(Boolean)
  return partes.length ? partes.join(' · ') : 'Sin presupuesto'
}

export type Rinde = {
  filas: FilaRinde[]
  /**
   * Entregados que no se pueden medir: sin presupuesto detras no hay horas
   * ni coste. Se cuentan a la vista en vez de desaparecer, para que no
   * parezca que el taller rinde mejor de lo que rinde.
   */
  sinMedir: number
  /**
   * El del medio, no el promedio.
   *
   * Un solo encargo redondo con pocas horas levanta el promedio y hace
   * creer que el taller entero rinde asi. La mediana aguanta: es lo que
   * pasa en un trabajo normal.
   */
  mediana: number | null
}

export function rindePorTrabajo(trabajos: TrabajoRinde[]): Rinde {
  const filas: FilaRinde[] = []
  let sinMedir = 0

  for (const t of trabajos) {
    if (t.estado !== 'entregado') continue

    /* Sin horas no hay division posible, y sin coste lo que "queda" seria
       todo el precio: las dos cosas vienen del presupuesto, asi que un
       pedido escrito a mano no se puede medir y se cuenta aparte. */
    if (!(t.horasMano > 0) || t.coste == null) {
      sinMedir++
      continue
    }

    const quedo = r2((t.total ?? 0) - t.coste - (t.igv ?? 0) - (t.renta ?? 0))
    filas.push({
      id: t.id,
      etiqueta: t.etiqueta,
      pieza: t.pieza,
      que: queFue(t.trabajo, t.tamano),
      horasMano: r2(t.horasMano),
      quedo,
      porHora: r2(quedo / t.horasMano),
    })
  }

  /* De mejor a peor, que es el orden en que se decide: lo de arriba se
     busca mas y lo de abajo se cotiza mas caro o se deja ir. */
  filas.sort((a, b) => b.porHora - a.porHora || b.quedo - a.quedo)

  return { filas, sinMedir, mediana: medianaDe(filas.map((f) => f.porHora)) }
}

/** La del medio. Con un numero par de valores, el promedio de las dos. */
export function medianaDe(valores: number[]): number | null {
  if (!valores.length) return null
  const o = [...valores].sort((a, b) => a - b)
  const m = Math.floor(o.length / 2)
  return o.length % 2 ? o[m]! : r2((o[m - 1]! + o[m]!) / 2)
}
