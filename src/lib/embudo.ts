/**
 * El embudo: de donde vienen las consultas y por que se caen.
 *
 * El formulario de la web ya guarda en cada solicitud la campaña (utm) o el
 * dominio de la pagina anterior. Son meses de datos que nadie ha mirado
 * nunca, porque en crudo no se pueden contar: "l.instagram.com",
 * "instagram.com" y "instagram / cpc / navidad" son el mismo canal escrito
 * de tres maneras. Esto los junta y los sigue hasta el dinero.
 *
 * Sin calculo en el componente: aqui es donde se puede comprobar.
 */

/* El primero que acierte gana, asi que el orden importa. Correo va antes de
   Google a proposito: quien entra desde un enlace en Gmail llega con
   mail.google.com, y contarlo como busqueda de Google seria mentira. */
const CANALES: [string, string[]][] = [
  ['Instagram', ['instagram', 'ig.me']],
  ['TikTok', ['tiktok']],
  ['Facebook', ['facebook', 'fb.com', 'fb.me', 'fbclid']],
  ['WhatsApp', ['whatsapp', 'wa.me']],
  ['YouTube', ['youtube', 'youtu.be']],
  ['Correo', ['mail', 'newsletter', 'outlook']],
  ['Google', ['google', 'gclid']],
  ['X / Twitter', ['twitter', 't.co', 'x.com']],
]

/**
 * Sin origen no significa que no sepamos nada: WhatsApp borra de donde
 * viene el enlace, asi que casi todo lo que cae aqui son tus propios
 * mensajes y la gente que escribio monkeds.com a mano.
 */
export const SIN_ORIGEN = 'Directo o WhatsApp'

/** Una cotizacion que escribiste tu sin que la web viera pasar la consulta. */
export const A_MANO = 'Sin pasar por la web'

/** Un canal con nombre, o el texto crudo si no lo reconozco. */
export function canalDe(origen?: string | null): string {
  const t = (origen ?? '')
    .toLowerCase()
    .trim()
    .replace(/^www\./, '')
  if (!t) return SIN_ORIGEN
  for (const [nombre, pistas] of CANALES) {
    if (pistas.some((p) => t.includes(p))) return nombre
  }
  /* Lo que no reconozco sale tal cual, no a un cajon de "otros": asi te
     enteras de un canal que yo no puse en la lista. */
  return t.slice(0, 30)
}

export type SolicitudMin = { id: number; origen?: string | null }

export type CotizacionMin = {
  solicitud?: number | { id: number } | null
  estado?: string | null
  total?: number | null
  motivo?: string | null
}

export type FilaCanal = {
  canal: string
  consultas: number
  cotizadas: number
  cerradas: number
  vendido: number
  /** De las cotizadas, cuantas cerraron. null si de ese canal no cotizaste ninguna. */
  cierre: number | null
}

/**
 * Las dos colecciones cruzadas en una tabla: consultas, cuantas llegaron a
 * cotizarse, cuantas cerraron y cuanto dinero trajo cada canal.
 */
export function embudoPorCanal(
  solicitudes: SolicitudMin[],
  cotizaciones: CotizacionMin[],
): FilaCanal[] {
  const filas = new Map<string, FilaCanal>()
  const fila = (canal: string) => {
    let f = filas.get(canal)
    if (!f) {
      f = { canal, consultas: 0, cotizadas: 0, cerradas: 0, vendido: 0, cierre: null }
      filas.set(canal, f)
    }
    return f
  }

  // De que canal es cada solicitud, para encontrarlo luego por su id.
  const canalDeSolicitud = new Map<number, string>()
  for (const s of solicitudes) {
    const canal = canalDe(s.origen)
    canalDeSolicitud.set(s.id, canal)
    fila(canal).consultas++
  }

  for (const c of cotizaciones) {
    const id = typeof c.solicitud === 'object' && c.solicitud ? c.solicitud.id : c.solicitud
    const canal = (typeof id === 'number' && canalDeSolicitud.get(id)) || A_MANO
    const f = fila(canal)
    f.cotizadas++
    if (c.estado === 'aceptada') {
      f.cerradas++
      f.vendido += c.total ?? 0
    }
  }

  for (const f of filas.values()) {
    f.cierre = f.cotizadas ? Math.round((f.cerradas / f.cotizadas) * 100) : null
  }

  /* El dinero manda el orden. Ordenar por consultas pondria arriba al canal
     que mas te escribe, que no es lo mismo que el que mas te paga: esa
     confusion es justo la que esta tabla existe para deshacer. */
  return [...filas.values()].sort(
    (a, b) => b.vendido - a.vendido || b.cerradas - a.cerradas || b.consultas - a.consultas,
  )
}

/**
 * Por que se cayo una cotizacion. La clave es lo que se guarda en la base;
 * el texto es lo que se lee en el panel.
 */
export const MOTIVOS = {
  precio: 'Le pareció caro',
  plazo: 'Lo quería antes',
  no_respondio: 'Nunca respondió',
  otro_taller: 'Se fue con otro',
  preguntando: 'Solo estaba preguntando',
  otro: 'Otro',
} as const

export type Motivo = keyof typeof MOTIVOS

export type FilaMotivo = { motivo: string; cuantas: number; perdido: number }

/**
 * Las rechazadas agrupadas por motivo, y cuantas se quedaron sin explicar.
 *
 * Las sin explicar importan tanto como el resto: una tabla hecha con la
 * mitad de las perdidas apunta al arreglo equivocado con mucha seguridad.
 */
export function motivosContados(cotizaciones: CotizacionMin[]): {
  filas: FilaMotivo[]
  sinMotivo: number
} {
  const cuenta = new Map<string, FilaMotivo>()
  let sinMotivo = 0

  for (const c of cotizaciones) {
    if (c.estado !== 'rechazada') continue
    const clave = c.motivo
    if (!clave || !(clave in MOTIVOS)) {
      sinMotivo++
      continue
    }
    const texto = MOTIVOS[clave as Motivo]
    const f = cuenta.get(texto) ?? { motivo: texto, cuantas: 0, perdido: 0 }
    f.cuantas++
    f.perdido += c.total ?? 0
    cuenta.set(texto, f)
  }

  return {
    filas: [...cuenta.values()].sort((a, b) => b.cuantas - a.cuantas || b.perdido - a.perdido),
    sinMotivo,
  }
}
