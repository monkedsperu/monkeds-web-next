/**
 * Que te estan pidiendo, contado por pieza.
 *
 * Una lista de espera suelta no sirve de nada: lo que hay que ver es cuando
 * una pieza junto gente suficiente para que valga la pena abrir una tirada,
 * porque preparar el modelo cuesta lo mismo para uno que para ocho.
 *
 * El umbral no es una prediccion, es la regla de "con estos ya no estas
 * apostando": con cuatro personas pidiendo lo mismo, una tirada corta se
 * paga sola aunque la mitad se arrepienta.
 */

export const PARA_TIRADA = 4

export type InteresMin = {
  /** Id de la pieza, o la pieza entera si vino poblada. */
  pieza?: number | { id: number; titulo?: string | null; slug?: string | null } | null
  avisado?: boolean | null
}

export type FilaDemanda = {
  pieza: number
  titulo: string
  slug: string | null
  cuantos: number
  /** A los que todavia no les escribiste. */
  sinAvisar: number
  /** Si ya hay para abrir tirada. */
  lista: boolean
}

export type Demanda = {
  filas: FilaDemanda[]
  /** Cuantas personas hay esperando en total. */
  cuantos: number
  /** Cuantas piezas llegaron al umbral. */
  listas: number
}

export function demandaPorPieza(intereses: InteresMin[]): Demanda {
  const por = new Map<number, FilaDemanda>()

  for (const i of intereses) {
    /* La relacion llega como numero o como objeto segun el `depth` de la
       consulta. Las dos formas son normales y las dos tienen que contar. */
    const obj = typeof i.pieza === 'object' && i.pieza ? i.pieza : null
    const id = obj ? obj.id : typeof i.pieza === 'number' ? i.pieza : null
    /* Sin pieza no se puede agrupar. Pasa si se borro la pieza y quedo el
       interes colgando. */
    if (id == null) continue

    let f = por.get(id)
    if (!f) {
      f = {
        pieza: id,
        titulo: obj?.titulo || `Pieza ${id}`,
        slug: obj?.slug ?? null,
        cuantos: 0,
        sinAvisar: 0,
        lista: false,
      }
      por.set(id, f)
    }
    /* El nombre lo pone cualquier fila que lo traiga, no la primera: con
       `depth: 0` llegan numeros pelados y el titulo se quedaria en el
       "Pieza 7" de relleno aunque otra fila lo supiera. */
    if (obj?.titulo) f.titulo = obj.titulo
    if (obj?.slug) f.slug = obj.slug
    f.cuantos++
    if (!i.avisado) f.sinAvisar++
  }

  const filas = [...por.values()]
  for (const f of filas) f.lista = f.cuantos >= PARA_TIRADA

  /* Por cuantos esperan: arriba lo que mas gente quiere, que es lo
     siguiente que conviene hacer. */
  filas.sort((a, b) => b.cuantos - a.cuantos || b.sinAvisar - a.sinAvisar)

  return {
    filas,
    cuantos: intereses.length,
    listas: filas.filter((f) => f.lista).length,
  }
}
