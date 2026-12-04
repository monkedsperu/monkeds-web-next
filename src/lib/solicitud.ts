/**
 * Lo que se puede saber de una peticion de la web.
 */

export type Rango = { desde: number; hasta: number }

export type SolicitudMinima = {
  estimadoDesde?: number | null
  estimadoHasta?: number | null
  mensaje?: string | null
}

/**
 * El rango que la calculadora le enseño al cliente.
 *
 * Primero mira las columnas. Si estan vacias lo saca del mensaje, donde
 * el cotizador siempre escribe una linea "Estimado: S/ 627 - S/ 733":
 * las peticiones anteriores a que esto se guardara aparte son justo las
 * que hay encima de la mesa ahora, y dejarlas sin aviso por un detalle de
 * cuando se programo no tiene sentido.
 */
export function rangoOfrecido(s: SolicitudMinima | null | undefined): Rango | null {
  if (!s) return null

  const desde = Number(s.estimadoDesde)
  const hasta = Number(s.estimadoHasta)
  if (desde > 0 && hasta > 0) return { desde, hasta }

  // Acepta guion normal, medio o largo, que de los tres sale algun dia.
  const m = /estimado:\s*s\/\s*([\d.,]+)\s*[-–—]\s*s\/\s*([\d.,]+)/i.exec(s.mensaje ?? '')
  if (!m) return null

  const n = (t: string) => Number(t.replace(/\./g, '').replace(',', '.'))
  const a = n(m[1])
  const b = n(m[2])
  return a > 0 && b > 0 ? { desde: Math.min(a, b), hasta: Math.max(a, b) } : null
}

/**
 * Como queda un precio frente a lo que se le prometio.
 *
 * Importan los dos lados. Pasarse hace que el cliente se sienta
 * enganyado; quedarse corto es regalar trabajo, y encima le confirma que
 * el numero de la web era el bueno. Un desvio grande suele ser un cero de
 * mas o unos gramos mal puestos, no una decision.
 */
export function encaje(precio: number, r: Rango) {
  if (precio <= 0) return null
  if (precio < r.desde) {
    return {
      nivel: (precio < r.desde * 0.8 ? 'alarma' : 'aviso') as 'alarma' | 'aviso',
      texto: `Te quedas ${Math.round(((r.desde - precio) / r.desde) * 100)}% por debajo de lo que esperaba pagar`,
    }
  }
  if (precio > r.hasta) {
    return {
      nivel: (precio > r.hasta * 1.2 ? 'alarma' : 'aviso') as 'alarma' | 'aviso',
      texto: `Te pasas ${Math.round(((precio - r.hasta) / r.hasta) * 100)}% de lo que se le ofrecio`,
    }
  }
  return { nivel: 'bien' as const, texto: 'Cae dentro de lo que se le ofrecio' }
}
