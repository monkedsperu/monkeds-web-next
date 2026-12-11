import type { Media, Pieza } from '@/payload-types'

export const soles = (n: number) => 'S/ ' + Math.round(n).toLocaleString('es-PE')

/**
 * Con centimos. En el catalogo redondear esta bien, pero un presupuesto es
 * un compromiso: si dice 251 y la boleta dice 251.16, el cliente pregunta.
 */
export const solesExacto = (n: number) =>
  'S/ ' + n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** +51 933 005 573 a partir de 51933005573. */
export function telefono(n: string) {
  const d = (n || '').replace(/\D/g, '')
  const sinPais = d.startsWith('51') ? d.slice(2) : d
  return sinPais.length === 9
    ? `+51 ${sinPais.slice(0, 3)} ${sinPais.slice(3, 6)} ${sinPais.slice(6)}`
    : n
}

export const descuento = (p: { precio?: number | null; precioAntes?: number | null }) =>
  p.precio && p.precioAntes && p.precioAntes > p.precio
    ? Math.round((1 - p.precio / p.precioAntes) * 100)
    : 0

export const ALTO_POR_ESCALA: Record<string, number> = {
  '1/4': 45,
  '1/6': 30,
  '1/8': 22,
  '1/10': 18,
}

/** Etiqueta de disponibilidad. Nunca decimos "agotado": se vende por encargo. */
/**
 * Cuando se entrega una pieza por encargo.
 *
 * Hay dos formas de decirlo y conviven: el plazo en semanas, que cuenta
 * desde el adelanto, y una fecha fija, que es la que sirve para juntar
 * pedidos y armarlos en tanda ("primera entrega, 15 de diciembre").
 *
 * La fecha manda mientras no haya pasado. En cuanto pasa se vuelve al plazo
 * en semanas solo: una ficha que anuncia una entrega de la semana pasada es
 * peor que no decir nada, y nadie se acuerda de ir a borrar el campo.
 */
export function plazoDe(p: Pieza, hoy = new Date()) {
  const fecha = p.fechaEntrega ? new Date(p.fechaEntrega) : null
  // Se compara contra el principio del dia: una entrega fechada hoy vale
  // hasta medianoche, no hasta la hora exacta en que se guardo el campo.
  const desde = new Date(hoy)
  desde.setHours(0, 0, 0, 0)
  const vigente = fecha && !Number.isNaN(fecha.getTime()) && fecha >= desde ? fecha : null
  const semanas = p.plazoSemanas ?? 4

  if (!vigente) return { corto: `${semanas} sem`, largo: `${semanas} semanas`, fechada: false }

  const dia = vigente.getDate()
  // En minuscula: en espanyol los meses no se capitalizan, y el ICU de Node
  // los devuelve con mayuscula inicial segun la version.
  const nombreMes = (formato: 'long' | 'short') =>
    vigente.toLocaleDateString('es-PE', { month: formato }).replace('.', '').toLowerCase()
  const mes = nombreMes('long')
  const mesCorto = nombreMes('short')
  // El año solo si no es este: "15 de diciembre" se lee mejor que
  // "15 de diciembre de 2026", y en enero deja de ser ambiguo.
  const anyo = vigente.getFullYear() === hoy.getFullYear() ? '' : ` de ${vigente.getFullYear()}`

  return { corto: `${dia} ${mesCorto}`, largo: `${dia} de ${mes}${anyo}`, fechada: true }
}

export function disponibilidad(p: Pieza) {
  /*
   * Marcarla "en stock" basta: el numero de unidades es para saber
   * cuantas quedan, no para decidir si esta disponible. Antes, con el
   * contador en cero -que es como nace- el catalogo seguia diciendo "por
   * encargo" por mucho que la hubieras puesto a la venta.
   */
  /*
   * Una tirada numerada se cuenta, no se describe.
   *
   * "Quedan 3 de 8" es lo que compra un coleccionista, y es lo unico que
   * distingue una tanda corta de un encargo cualquiera: si no se dice
   * cuantas hay, no hay edicion, hay una pieza mas.
   *
   * Agotada se dice "edicion completa" y no "agotado". No es un eufemismo:
   * una tirada termina a proposito, y lo que sigue abierto es que te avisen
   * si se abre otra, que es lo que ofrece el boton de debajo.
   */
  if (p.edicion && (p.edicionTotal ?? 0) > 0) {
    const quedan = p.modoVenta === 'stock' ? (p.stock ?? 0) : (p.edicionTotal ?? 0)
    return quedan > 0
      ? { clase: 'sello--stock', texto: `${quedan} de ${p.edicionTotal}` }
      : { clase: '', texto: 'Edición completa' }
  }
  if (p.modoVenta === 'stock') {
    return { clase: 'sello--stock', texto: (p.stock ?? 0) > 1 ? `${p.stock} en stock` : 'En stock' }
  }
  if (p.modoVenta === 'cotizar') return { clase: '', texto: 'A cotizar' }
  const plazo = plazoDe(p)
  /*
   * Se le pregunta a `plazoDe`, no al campo.
   *
   * `p.fechaEntrega` sigue teniendo valor cuando la fecha ya paso, y
   * `plazoDe` -que si lo comprueba- devuelve entonces las semanas. Juntar
   * las dos cosas daba el cartel "Entrega 4 sem", que no quiere decir
   * nada.
   */
  return {
    clase: 'sello--encargo',
    texto: plazo.fechada ? `Entrega ${plazo.corto}` : `Por encargo · ${plazo.corto}`,
  }
}

export type ImagenSrc = {
  src: string
  alt: string
  width: number
  height: number
  /** Las otras medidas del mismo archivo, para que el navegador elija. */
  srcSet?: string
}

/**
 * Pasa la URL de Payload por la ruta que pone la marca de agua.
 *
 *   /api/media/file/arthas-800x1067.avif  ->  /foto/arthas-800x1067.avif
 *
 * Solo el nombre del archivo, que es lo único que la ruta acepta. Si la URL
 * no tiene la forma esperada se devuelve tal cual: más vale una foto sin
 * marca que un hueco en la tienda.
 */
export function conMarca(url: string): string {
  // Solo las que sirve Payload desde el disco de esta maquina, que es lo
  // unico que la ruta /foto sabe leer. El dia que las fotos vivan en S3,
  // esto las dejara pasar sin marca en vez de apuntar a un 404.
  const prefijo = '/api/media/file/'
  if (!url.startsWith(prefijo)) return url
  const nombre = url.slice(prefijo.length).split('?')[0]
  return /^[A-Za-z0-9._-]+$/.test(nombre) ? `/foto/${nombre}` : url
}

/**
 * Saca src/alt de un upload de Payload, con el tamaño pedido si existe.
 *
 * Devuelve además un srcSet con las medidas de 800 y 1600 px. Sin él, un
 * teléfono de 360 px se bajaba el mismo archivo de 1600 px que un monitor:
 * en la portada eso eran megas de más por visita. El recorte cuadrado de
 * 400 px queda fuera a propósito, porque deforma lo que no es cuadrado.
 *
 * Con `marca` la foto sale firmada con monkeds.com. Va activado donde se
 * enseña la obra (catálogo, ficha de pieza, modelos 3D) y desactivado donde
 * estorbaría: el logotipo, el QR de Yape, la foto del taller, las fotos del
 * seguimiento de un pedido, que son para el cliente que ya compró.
 */
export function imagen(
  valor: number | Media | null | undefined,
  tamano: 'thumb' | 'card' | 'full' = 'card',
  marca = false,
): ImagenSrc | null {
  if (!valor || typeof valor === 'number') return null
  const variante = valor.sizes?.[tamano]
  const url = (u: string) => (marca ? conMarca(u) : u)

  const anchos: string[] = []
  for (const medida of ['card', 'full'] as const) {
    const v = valor.sizes?.[medida]
    if (v?.url && v.width) anchos.push(`${url(v.url)} ${v.width}w`)
  }

  return {
    src: url(variante?.url ?? valor.url ?? ''),
    alt: valor.alt ?? '',
    width: variante?.width ?? valor.width ?? 1200,
    height: variante?.height ?? valor.height ?? 1600,
    srcSet: tamano === 'thumb' || anchos.length < 2 ? undefined : anchos.join(', '),
  }
}

/** Todas las fotos de una pieza, con su etiqueta, para la galería. */
export function galeriaDe(p: Pieza) {
  const fotos: { img: ImagenSrc; etiqueta: string }[] = []
  const portada = imagen(p.portada, 'full', true)
  if (portada) fotos.push({ img: portada, etiqueta: 'Final' })

  for (const fila of p.galeria ?? []) {
    const img = imagen(fila.imagen, 'full', true)
    if (img) fotos.push({ img, etiqueta: 'Detalle' })
  }
  const ETAPAS: Record<string, string> = {
    modelado: 'Modelado',
    impresion: 'Impresión',
    curado: 'Curado',
    imprimado: 'Imprimado',
    pintado: 'Pintado',
    final: 'Acabado',
  }
  for (const fila of p.proceso ?? []) {
    const img = imagen(fila.imagen, 'full', true)
    if (img) fotos.push({ img, etiqueta: ETAPAS[fila.etapa] ?? 'Proceso' })
  }
  return fotos
}
