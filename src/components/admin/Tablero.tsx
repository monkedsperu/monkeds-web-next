import Link from 'next/link'
import { getPayload } from 'payload'
import config from '@payload-config'
import { pagadoDe, resumirPedidos, type PedidoMin } from '@/lib/tablero'

/**
 * Lo que hay que saber nada mas entrar.
 *
 * El panel abria en una lista de colecciones, que es un archivador: dice
 * donde esta todo y no dice que hacer. Esto responde las dos preguntas
 * que se hacen cada mañana: que esta esperandome, y como va el dinero.
 *
 * Es un componente de servidor: pregunta a la base directamente, sin
 * pasar por la API ni esperar a que el navegador cargue nada.
 */

const soles = (n: number) => 'S/ ' + Math.round(n).toLocaleString('es-PE')

export async function Tablero() {
  const payload = await getPayload({ config })

  const [pedidos, solicitudes, cotizaciones] = await Promise.all([
    // depth 2: el pedido trae su cotizacion y, dentro, su presupuesto,
    // que es donde esta el coste de produccion.
    payload.find({ collection: 'pedidos', limit: 500, depth: 2, overrideAccess: true }),
    payload.count({ collection: 'solicitudes', where: { estado: { equals: 'nueva' } } }),
    payload.count({ collection: 'cotizaciones', where: { estado: { equals: 'enviada' } } }),
  ])

  const filas: (PedidoMin & { id: number; cliente: string; pieza: string })[] = pedidos.docs.map(
    (p) => {
      const cot = typeof p.cotizacion === 'object' ? p.cotizacion : null
      const presu = cot && typeof cot.presupuesto === 'object' ? cot.presupuesto : null
      return {
        id: p.id as number,
        cliente: p.clienteNombre ?? 'Sin nombre',
        pieza: p.items?.[0]?.descripcion ?? 'Sin detalle',
        estado: p.estado,
        total: p.total,
        pagos: p.pagos,
        fechaEntrega: p.fechaEntrega,
        igv: cot?.igv,
        renta: null,
        coste: presu?.subtotal,
      }
    },
  )

  const r = resumirPedidos(filas)
  const abiertos = filas.filter((f) => f.estado !== 'entregado' && f.estado !== 'cancelado')
  const mes = new Date().toLocaleDateString('es-PE', { month: 'long' })

  const dato = (k: string, v: string, nota?: string) => (
    <div className="mk-tablero__dato" key={k}>
      <span className="mk-tablero__k">{k}</span>
      <span className="mk-tablero__v">{v}</span>
      {nota && <span className="mk-tablero__n">{nota}</span>}
    </div>
  )

  return (
    <div className="mk-tablero">
      <h2>Te está esperando</h2>
      <div className="mk-tablero__fila">
        <Link href="/admin/collections/solicitudes?where[estado][equals]=nueva">
          {dato('Peticiones sin responder', String(solicitudes.totalDocs))}
        </Link>
        <Link href="/admin/collections/cotizaciones?where[estado][equals]=enviada">
          {dato('Cotizaciones sin respuesta', String(cotizaciones.totalDocs))}
        </Link>
        <Link href="/admin/collections/pedidos">{dato('Piezas en el taller', String(r.enTaller))}</Link>
        <Link href="/admin/collections/pedidos">
          {dato('Esperando el adelanto', String(r.sinAdelanto))}
        </Link>
        {r.atrasados > 0 && (
          <Link className="mk-tablero__alarma" href="/admin/collections/pedidos">
            {dato('Con el plazo pasado', String(r.atrasados), 'escríbeles tú antes')}
          </Link>
        )}
      </div>

      <h2>El dinero</h2>
      <div className="mk-tablero__fila">
        {dato('Cobrado en ' + mes, soles(r.cobradoMes))}
        {dato('Falta por cobrar', soles(r.porCobrar), 'de lo que sigue abierto')}
      </div>

      <h2>Lo que tienes en marcha</h2>
      <div className="mk-tablero__fila">
        {dato('Venta', soles(r.ventaAbierta))}
        {dato('Cuesta hacerlo', soles(r.costeAbierto))}
        {dato('Ganancia', soles(r.gananciaAbierta), `${r.margen}% de la venta`)}
      </div>
      <p className="mk-tablero__pie">
        La ganancia descuenta el coste y los impuestos: el IGV y la renta se cobran al cliente
        pero se le entregan a SUNAT, no son tuyos. Un pedido que no venga de un presupuesto suma
        en la venta pero no en el coste, así que el margen sale mejor de lo que es.
      </p>

      {abiertos.length > 0 && (
        <table className="mk-tablero__tabla">
          <thead>
            <tr>
              <th>Pedido</th>
              <th>Estado</th>
              <th>Total</th>
              <th>Pagado</th>
              <th>Coste</th>
            </tr>
          </thead>
          <tbody>
            {abiertos.map((p) => (
              <tr key={p.id}>
                <td>
                  <Link href={`/admin/collections/pedidos/${p.id}`}>
                    MK-{String(p.id).padStart(4, '0')} · {p.cliente}
                  </Link>
                  <small>{p.pieza}</small>
                </td>
                <td>{p.estado}</td>
                <td>{soles(p.total ?? 0)}</td>
                <td>{soles(pagadoDe(p))}</td>
                <td>{p.coste ? soles(p.coste) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
