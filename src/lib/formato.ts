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
export function disponibilidad(p: Pieza) {
  if (p.modoVenta === 'stock' && (p.stock ?? 0) > 0) {
    return { clase: 'sello--stock', texto: (p.stock ?? 0) > 1 ? `${p.stock} en stock` : 'En stock' }
  }
  if (p.modoVenta === 'cotizar') return { clase: '', texto: 'A cotizar' }
  return { clase: 'sello--encargo', texto: `Por encargo · ${p.plazoSemanas ?? 4} sem` }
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
 * Saca src/alt de un upload de Payload, con el tamaño pedido si existe.
 *
 * Devuelve además un srcSet con las medidas de 800 y 1600 px. Sin él, un
 * teléfono de 360 px se bajaba el mismo archivo de 1600 px que un monitor:
 * en la portada eso eran megas de más por visita. El recorte cuadrado de
 * 400 px queda fuera a propósito, porque deforma lo que no es cuadrado.
 */
export function imagen(
  valor: number | Media | null | undefined,
  tamano: 'thumb' | 'card' | 'full' = 'card',
): ImagenSrc | null {
  if (!valor || typeof valor === 'number') return null
  const variante = valor.sizes?.[tamano]

  const anchos: string[] = []
  for (const medida of ['card', 'full'] as const) {
    const v = valor.sizes?.[medida]
    if (v?.url && v.width) anchos.push(`${v.url} ${v.width}w`)
  }

  return {
    src: variante?.url ?? valor.url ?? '',
    alt: valor.alt ?? '',
    width: variante?.width ?? valor.width ?? 1200,
    height: variante?.height ?? valor.height ?? 1600,
    srcSet: tamano === 'thumb' || anchos.length < 2 ? undefined : anchos.join(', '),
  }
}

/** Todas las fotos de una pieza, con su etiqueta, para la galería. */
export function galeriaDe(p: Pieza) {
  const fotos: { img: ImagenSrc; etiqueta: string }[] = []
  const portada = imagen(p.portada, 'full')
  if (portada) fotos.push({ img: portada, etiqueta: 'Final' })

  for (const fila of p.galeria ?? []) {
    const img = imagen(fila.imagen, 'full')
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
    const img = imagen(fila.imagen, 'full')
    if (img) fotos.push({ img, etiqueta: ETAPAS[fila.etapa] ?? 'Proceso' })
  }
  return fotos
}
