/**
 * Las cuentas de la pantalla de inicio.
 *
 * Aparte del componente para poder comprobarlas: un tablero que miente
 * es peor que no tener tablero, porque se decide con el sin volver a
 * mirar los papeles.
 */

export type PagoMin = { monto?: number | null; fecha?: string | null }

export type PedidoMin = {
  estado: string
  total?: number | null
  pagos?: PagoMin[] | null
  fechaEntrega?: string | null
  /** De la cotizacion: lo que no es tuyo aunque lo cobres. */
  igv?: number | null
  renta?: number | null
  /** Del presupuesto: lo que cuesta hacerla. */
  coste?: number | null
}

/** Terminados o anulados: ya no son trabajo por delante. */
const CERRADOS = new Set(['entregado', 'cancelado'])
/** Con la pieza ya en la mesa. */
const EN_TALLER = new Set(['modelado', 'impresion', 'imprimado', 'pintado', 'listo'])

const r2 = (n: number) => Math.round(n * 100) / 100

const mismoMes = (iso: string | null | undefined, ref: Date) => {
  if (!iso) return false
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return false
  return d.getFullYear() === ref.getFullYear() && d.getMonth() === ref.getMonth()
}

export const pagadoDe = (p: PedidoMin) =>
  r2((p.pagos ?? []).reduce((s, x) => s + (x.monto ?? 0), 0))

export type Resumen = {
  /** Lo que entro de verdad este mes, sea de pedidos viejos o nuevos. */
  cobradoMes: number
  /** Lo que falta por cobrar de lo que sigue abierto. */
  porCobrar: number
  /** Suma de los pedidos abiertos, cobrados o no. */
  ventaAbierta: number
  /** Lo que cuesta hacer esos pedidos. */
  costeAbierto: number
  /** Lo que queda despues del coste y de los impuestos. */
  gananciaAbierta: number
  /** Que parte de la venta es ganancia, en por ciento. */
  margen: number
  enTaller: number
  sinAdelanto: number
  atrasados: number
}

/**
 * Resume los pedidos.
 *
 * La ganancia descuenta el IGV y la renta, que se cobran al cliente pero
 * se le entregan a SUNAT: contarlos como ingreso propio es la forma mas
 * facil de creerse mas rico de lo que uno es.
 *
 * Un pedido sin coste conocido (porque no venia de un presupuesto) suma
 * en la venta pero no en el coste. Se cuenta aparte para que el margen
 * no parezca mejor de lo que es.
 */
export function resumirPedidos(pedidos: PedidoMin[], hoy = new Date()): Resumen {
  let cobradoMes = 0
  let porCobrar = 0
  let ventaAbierta = 0
  let costeAbierto = 0
  let impuestosAbiertos = 0
  let enTaller = 0
  let sinAdelanto = 0
  let atrasados = 0

  const corte = new Date(hoy)
  corte.setHours(0, 0, 0, 0)

  for (const p of pedidos) {
    for (const pago of p.pagos ?? []) {
      if (mismoMes(pago.fecha, hoy)) cobradoMes += pago.monto ?? 0
    }

    if (CERRADOS.has(p.estado)) continue

    const total = p.total ?? 0
    ventaAbierta += total
    porCobrar += Math.max(0, total - pagadoDe(p))
    costeAbierto += p.coste ?? 0
    impuestosAbiertos += (p.igv ?? 0) + (p.renta ?? 0)

    if (EN_TALLER.has(p.estado)) enTaller++
    if (p.estado === 'adelanto_pendiente' || p.estado === 'cotizado') sinAdelanto++
    if (p.fechaEntrega && new Date(p.fechaEntrega) < corte) atrasados++
  }

  const ganancia = r2(ventaAbierta - costeAbierto - impuestosAbiertos)
  return {
    cobradoMes: r2(cobradoMes),
    porCobrar: r2(porCobrar),
    ventaAbierta: r2(ventaAbierta),
    costeAbierto: r2(costeAbierto),
    gananciaAbierta: ganancia,
    margen: ventaAbierta ? Math.round((ganancia / ventaAbierta) * 100) : 0,
    enTaller,
    sinAdelanto,
    atrasados,
  }
}
