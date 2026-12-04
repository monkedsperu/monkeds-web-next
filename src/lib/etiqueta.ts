/**
 * El rotulo con el que una ficha se reconoce en una lista.
 *
 * Los desplegables de Payload enseñan el campo que marca `useAsTitle`, y
 * un nombre a secas no sirve: tres "Edgar Medina" seguidos no se
 * distinguen, y hay que abrirlos uno por uno para saber cual es cual. Con
 * un monto y una fecha al lado se reconocen de un vistazo.
 *
 * Se guarda en una columna en vez de calcularse al leer porque Payload no
 * admite un campo virtual como titulo.
 */

const soles = (n: number) => 'S/ ' + Math.round(n).toLocaleString('es-PE')

const dia = (v: unknown) => {
  const d = v ? new Date(v as string) : new Date()
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString('es-PE', { day: 'numeric', month: 'short' }).replace('.', '')
}

/** Junta lo que haya, sin separadores sueltos cuando algo falta. */
export function rotulo(...partes: (string | number | null | undefined | false)[]) {
  const limpias = partes
    .map((p) => (typeof p === 'number' ? soles(p) : p))
    .filter((p): p is string => typeof p === 'string' && p.trim() !== '')
  return limpias.join(' · ') || 'Sin titulo'
}

export { dia, soles }
