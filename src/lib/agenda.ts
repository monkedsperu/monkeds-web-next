/**
 * La carga del taller, semana a semana.
 *
 * Tu inventario no es resina, son tus horas. Cada cotizacion que mandas
 * compromete horas que puede que ya esten vendidas, y el campo `semanas`
 * de la cotizacion -- el numero por el que el cliente te juzga -- se
 * teclea a mano, sin que nada diga cuanto hay ya metido en esas semanas.
 * Con tres pedidos cabe en la cabeza; con seis, no.
 *
 * Esto suma las horas que ya estan prometidas y dice que fecha se puede
 * prometer sin mentir. Aparte del componente para poder comprobarlo: una
 * agenda que miente es peor que no tener agenda, porque se promete con
 * ella sin volver a mirar.
 *
 * Los numeros salen de donde ya estaban: `horasTrabajo`, `horasResina` y
 * `horasFilamento` del presupuesto, que llega por el pedido -> cotizacion
 * -> presupuesto. No hay nada nuevo que apuntar.
 */

export type TrabajoMin = {
  id: number
  /** Como se lee en la lista: "MK-0004 · Ana". */
  etiqueta: string
  estado: string
  fechaEntrega?: string | null
  /** Las tuyas: preparar, lijar, imprimar, pintar, empacar. */
  horasMano: number
  /** De impresora: resina + filamento. */
  horasMaquina: number
}

export type Capacidad = { mano: number; maquina: number }

export type SemanaCarga = {
  /** Lunes de esa semana, a las 00:00. */
  inicio: Date
  /** Domingo de esa semana, que es la fecha que se puede prometer. */
  fin: Date
  mano: number
  maquina: number
  /** Las etiquetas de lo que cae en la semana, para poder enseñarlas. */
  trabajos: string[]
}

/**
 * Lo que ya no queda por hacer.
 *
 * Las horas de impresora se gastan en la impresion: de `imprimado` en
 * adelante la pieza ya salio de la maquina. Las tuyas se reparten entre
 * el modelado y el pintado, asi que cuentan hasta que la pieza esta
 * `listo`.
 *
 * Es a cero o a todo, sin porcentajes por etapa. Un "lleva el 40% del
 * pintado" seria precision inventada: nadie apunta eso, y la pregunta que
 * contesta esta pantalla -- me pase de lo que cabe -- se responde igual
 * sin ella.
 */
const MAQUINA_PENDIENTE = new Set(['cotizado', 'adelanto_pendiente', 'modelado', 'impresion'])
const MANO_PENDIENTE = new Set([
  'cotizado',
  'adelanto_pendiente',
  'modelado',
  'impresion',
  'imprimado',
  'pintado',
])

/** El lunes de la semana de una fecha, a las 00:00. */
export function lunesDe(fecha: Date): Date {
  const d = new Date(fecha)
  d.setHours(0, 0, 0, 0)
  // getDay(): 0 es domingo. El domingo pertenece a la semana que acaba.
  const dia = d.getDay()
  d.setDate(d.getDate() - (dia === 0 ? 6 : dia - 1))
  return d
}

const SEMANA_MS = 7 * 24 * 60 * 60 * 1000

/** Cuantas semanas enteras hay de un lunes a otro. */
const semanasEntre = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / SEMANA_MS)

/**
 * Reparte lo que falta de cada trabajo entre las semanas que le quedan.
 *
 * El reparto es parejo entre hoy y su fecha de entrega. No es lo que pasa
 * de verdad -- una impresion de 30 horas ocurre en dos noches, no estirada
 * en un mes -- pero para la pregunta que importa, si la semana que viene
 * esta llena, estirarlo es lo prudente: concentrarlo todo en una semana
 * daria semanas vacias que en realidad no lo estan.
 *
 * Un trabajo con la fecha pasada o sin fecha cae entero en la semana en
 * curso. Sin fecha porque no hay donde ponerlo; pasada porque es lo que
 * es: trabajo que deberia estar hecho y hoy te lo estas comiendo.
 */
export function cargaPorSemana(
  trabajos: TrabajoMin[],
  cuantas = 10,
  hoy = new Date(),
): SemanaCarga[] {
  const primerLunes = lunesDe(hoy)

  const semanas: SemanaCarga[] = Array.from({ length: cuantas }, (_, i) => {
    const inicio = new Date(primerLunes.getTime() + i * SEMANA_MS)
    const fin = new Date(inicio.getTime() + 6 * 24 * 60 * 60 * 1000)
    fin.setHours(23, 59, 59, 999)
    return { inicio, fin, mano: 0, maquina: 0, trabajos: [] }
  })

  for (const t of trabajos) {
    const mano = MANO_PENDIENTE.has(t.estado) ? Math.max(0, t.horasMano) : 0
    const maquina = MAQUINA_PENDIENTE.has(t.estado) ? Math.max(0, t.horasMaquina) : 0
    if (mano === 0 && maquina === 0) continue

    const entrega = t.fechaEntrega ? new Date(t.fechaEntrega) : null
    const valida = entrega && !Number.isNaN(entrega.getTime())
    // Cuantas semanas de la ventana ocupa: de la actual a la de su entrega.
    const hasta = valida ? semanasEntre(primerLunes, lunesDe(entrega)) : 0
    const ultima = Math.min(cuantas - 1, Math.max(0, hasta))
    const reparto = ultima + 1

    for (let i = 0; i <= ultima; i++) {
      semanas[i]!.mano += mano / reparto
      semanas[i]!.maquina += maquina / reparto
      semanas[i]!.trabajos.push(t.etiqueta)
    }
  }

  return semanas
}

export type Hueco = {
  /** La fecha que se puede prometer, o null si no cabe en la ventana. */
  fecha: Date | null
  /** Semanas desde hoy hasta esa fecha, que es lo que va en la cotizacion. */
  semanas: number | null
  /** Si hubo que esperar a que se vaciara algo. */
  hayCola: boolean
}

/**
 * Cuando se puede entregar un trabajo nuevo de tantas horas.
 *
 * Va acumulando las horas libres de cada semana hasta que caben las que
 * hacen falta, y devuelve el domingo de esa semana. Mira las dos
 * capacidades: un trabajo de mucha impresora puede caber en tus manos y
 * no en la maquina.
 *
 * Si no cabe en la ventana devuelve null, que se lee como "mas de diez
 * semanas": mejor eso que inventar una fecha.
 */
export function primerHueco(
  semanas: SemanaCarga[],
  horasMano: number,
  horasMaquina: number,
  cap: Capacidad,
): Hueco {
  let libreMano = 0
  let libreMaquina = 0
  const necesitaMano = Math.max(0, horasMano)
  const necesitaMaquina = Math.max(0, horasMaquina)

  for (let i = 0; i < semanas.length; i++) {
    const s = semanas[i]!
    libreMano += Math.max(0, cap.mano - s.mano)
    libreMaquina += Math.max(0, cap.maquina - s.maquina)

    if (libreMano >= necesitaMano && libreMaquina >= necesitaMaquina) {
      return { fecha: s.fin, semanas: i + 1, hayCola: i > 0 }
    }
  }

  return { fecha: null, semanas: null, hayCola: true }
}

/** Cuantas semanas de las que vienen estan por encima de lo que cabe. */
export function semanasPasadas(semanas: SemanaCarga[], cap: Capacidad): number {
  return semanas.filter((s) => s.mano > cap.mano || s.maquina > cap.maquina).length
}
