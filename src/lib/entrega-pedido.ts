/**
 * Cuando se entrega un pedido.
 *
 * En su propio archivo y no junto al resto de lo de pedidos porque de
 * aqui tira la coleccion, y aquella importa de la coleccion: juntos se
 * hacen un circulo y Payload no arranca.
 */

/** El primer pago que cuenta como adelanto, si ya entro. */
export function fechaDelAdelanto(
  pagos: { concepto?: string | null; fecha?: string | null }[] | null | undefined,
): string | null {
  const p = (pagos ?? []).find(
    (x) => (x.concepto === 'adelanto' || x.concepto === 'completo') && x.fecha,
  )
  return p?.fecha ?? null
}

/**
 * Cuando se entrega, contando desde el adelanto.
 *
 * El plazo que se le prometio es "tantas semanas desde el adelanto", no
 * desde que abriste el pedido: si lleva dos semanas esperando el pago, la
 * fecha tiene que moverse con el. Por eso antes del adelanto no hay fecha
 * que dar, solo el plazo.
 */
export function entregaEstimada(semanas: number, desdeISO: string | null): Date | null {
  if (!desdeISO || !Number.isFinite(semanas) || semanas <= 0) return null
  const d = new Date(desdeISO)
  if (Number.isNaN(d.getTime())) return null
  d.setDate(d.getDate() + Math.round(semanas) * 7)
  return d
}

export type Entrega =
  | { tipo: 'sin-adelanto'; semanas: number }
  | { tipo: 'estimada'; fecha: Date }
  | { tipo: 'vencida'; fecha: Date }

/**
 * Que decirle al cliente sobre la fecha.
 *
 * Una fecha ya pasada no se enseña como si nada: quien ve un plazo
 * vencido en su propia pagina se enfada mas que quien no ve ninguno. Se
 * marca como vencida para que la pagina diga otra cosa.
 */
export function comoVaLaEntrega(
  pedido: { semanas?: number | null; fechaEntrega?: string | null; estado: string },
  hoy = new Date(),
): Entrega | null {
  const entregado = pedido.estado === 'entregado' || pedido.estado === 'cancelado'
  if (entregado) return null

  if (!pedido.fechaEntrega) {
    const semanas = pedido.semanas ?? 0
    return semanas > 0 ? { tipo: 'sin-adelanto', semanas } : null
  }

  const fecha = new Date(pedido.fechaEntrega)
  if (Number.isNaN(fecha.getTime())) return null

  const corte = new Date(hoy)
  corte.setHours(0, 0, 0, 0)
  return fecha >= corte ? { tipo: 'estimada', fecha } : { tipo: 'vencida', fecha }
}
