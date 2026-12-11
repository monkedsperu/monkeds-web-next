/**
 * Quien ya te compro, agrupado por su numero.
 *
 * Un coleccionista que te compro una figura te compra cinco. El problema
 * es que hoy estan sueltos: un pedido cada uno, sin nada que los junte, asi
 * que la segunda venta -- la barata, la que no hay que ganarse con un
 * anuncio -- no se le ocurre a nadie porque no hay donde verla.
 *
 * Esto los junta por su WhatsApp y dice lo unico que hace falta para
 * decidir a quien escribirle: cuanto te ha dejado y cuanto hace que no
 * vuelve.
 *
 * No hay registro de clientes en la web ni lo va a haber: lo que identifica
 * a una persona aqui es su numero, que es por donde se vende.
 */

export type PedidoCliente = {
  whatsapp?: string | null
  nombre?: string | null
  estado: string
  /** Lo que de verdad entro: la suma de sus pagos, no el total del pedido. */
  pagado: number
  /** Cuando encargo. */
  creado?: string | null
}

export type FilaCliente = {
  /** Los nueve digitos finales, que es con lo que se agrupo. */
  clave: string
  nombre: string
  /** Tal como esta guardado, para armar el enlace de WhatsApp. */
  whatsapp: string
  pedidos: number
  gastado: number
  /** Dias desde el ultimo encargo, o null si ninguno tenia fecha. */
  diasSinVolver: number | null
}

export type Clientes = {
  filas: FilaCliente[]
  /** Cuantas personas distintas te han comprado. */
  cuantos: number
  /** De esas, cuantas volvieron. Es el numero que dice si hay negocio. */
  repiten: number
  /** Pedidos que no se pudieron atribuir porque no tenian numero. */
  sinNumero: number
}

/**
 * Los nueve digitos finales del numero.
 *
 * El mismo cliente esta guardado de varias formas segun por donde entro:
 * "+51 933 005 573" del formulario, "933005573" escrito a mano en el panel,
 * "51933005573" de un copiar y pegar. Sin normalizar, esas tres son tres
 * clientes distintos y la lista de recompra sale siempre vacia.
 *
 * Nueve porque es lo que mide un movil peruano sin el prefijo del pais, y
 * es la parte que no cambia entre las tres formas.
 *
 * ponytail: vale para Peru, que es donde se vende. Un cliente del
 * extranjero con un numero mas corto se agrupa por lo que tenga; si algun
 * dia se vende fuera, esto necesita el prefijo de pais.
 */
export function claveNumero(whatsapp?: string | null): string | null {
  const digitos = (whatsapp ?? '').replace(/\D/g, '')
  return digitos.length >= 6 ? digitos.slice(-9) : null
}

const r2 = (n: number) => Math.round(n * 100) / 100

const diasEntre = (iso: string, hoy: Date) =>
  Math.floor((hoy.getTime() - new Date(iso).getTime()) / 86400000)

export function agruparClientes(pedidos: PedidoCliente[], hoy = new Date()): Clientes {
  const por = new Map<string, FilaCliente & { ultimo: number | null }>()
  let sinNumero = 0

  for (const p of pedidos) {
    /* Un pedido anulado no es un cliente: ni pago ni se le hizo nada. */
    if (p.estado === 'cancelado') continue

    const clave = claveNumero(p.whatsapp)
    if (!clave) {
      sinNumero++
      continue
    }

    let f = por.get(clave)
    if (!f) {
      f = {
        clave,
        nombre: p.nombre?.trim() || 'Sin nombre',
        whatsapp: p.whatsapp ?? '',
        pedidos: 0,
        gastado: 0,
        diasSinVolver: null,
        ultimo: null,
      }
      por.set(clave, f)
    }

    f.pedidos++
    f.gastado = r2(f.gastado + p.pagado)

    /* El nombre del pedido mas reciente manda: si se corrigio una vez
       escrito mal, la correccion es la que vale. */
    const cuando = p.creado ? new Date(p.creado).getTime() : null
    if (cuando != null && !Number.isNaN(cuando) && (f.ultimo == null || cuando > f.ultimo)) {
      f.ultimo = cuando
      if (p.nombre?.trim()) f.nombre = p.nombre.trim()
      if (p.whatsapp) f.whatsapp = p.whatsapp
    }
  }

  const filas = [...por.values()].map(({ ultimo, ...f }) => ({
    ...f,
    diasSinVolver: ultimo == null ? null : diasEntre(new Date(ultimo).toISOString(), hoy),
  }))

  /* Por lo que te ha dejado, no por lo que hace que no vuelve: el que mas
     gasto es el que mas vale recuperar, aunque se fue hace menos. */
  filas.sort(
    (a, b) =>
      b.gastado - a.gastado ||
      b.pedidos - a.pedidos ||
      (b.diasSinVolver ?? 0) - (a.diasSinVolver ?? 0),
  )

  return {
    filas,
    cuantos: filas.length,
    repiten: filas.filter((f) => f.pedidos > 1).length,
    sinNumero,
  }
}
