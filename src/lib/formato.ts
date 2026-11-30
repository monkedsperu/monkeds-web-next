import type { Media, Pieza } from '@/payload-types'

export const soles = (n: number) => 'S/ ' + Math.round(n).toLocaleString('es-PE')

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

type ImagenSrc = { src: string; alt: string; width: number; height: number }

/** Saca src/alt de un upload de Payload, con el tamaño pedido si existe. */
export function imagen(
  valor: number | Media | null | undefined,
  tamano: 'thumb' | 'card' | 'full' = 'card',
): ImagenSrc | null {
  if (!valor || typeof valor === 'number') return null
  const variante = valor.sizes?.[tamano]
  return {
    src: variante?.url ?? valor.url ?? '',
    alt: valor.alt ?? '',
    width: variante?.width ?? valor.width ?? 1200,
    height: variante?.height ?? valor.height ?? 1600,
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
