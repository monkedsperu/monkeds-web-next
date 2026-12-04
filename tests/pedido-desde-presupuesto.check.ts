/**
 * Un pedido con presupuesto enlazado no hay que escribirlo dos veces.
 *
 *   npm run payload -- run tests/pedido-desde-presupuesto.check.ts
 *
 * Crea un presupuesto y dos pedidos de prueba, y los borra al terminar.
 */
import assert from 'assert'
import { getPayload } from 'payload'
import config from '@payload-config'

const payload = await getPayload({ config })
const presupuestos: number[] = []
const pedidos: number[] = []

try {
  // Un presupuesto normal: pieza, cliente, precio calculado.
  const p = await payload.create({
    collection: 'presupuestos',
    data: {
      // estado, comprobante y entrega llevan valor por defecto, pero
      // Payload los tipa como obligatorios igual: hay que darselos.
      estado: 'borrador',
      titulo: 'Prueba de enlace',
      cliente: 'Cliente de prueba',
      clienteWhatsapp: '51999888777',
      cantidad: 2,
      gramosResina: 300,
      horasResina: 8,
      horasTrabajo: 6,
      tamano: 'mediana',
      envio: 'recojo',
    },
    overrideAccess: true,
  })
  presupuestos.push(p.id as number)
  assert.ok(p.precioFinal && p.precioFinal > 0, 'el presupuesto deberia calcular un precio')

  // El ajuste mueve el total y el IGV se recalcula hacia atras.
  const conAjuste = await payload.update({
    collection: 'presupuestos',
    id: p.id,
    data: { ajuste: -50 },
    overrideAccess: true,
  })
  assert.strictEqual(
    conAjuste.precioFinal,
    Math.round((p.precioFinal! - 50) * 100) / 100,
    'el ajuste deberia restarse del total',
  )
  assert.ok(conAjuste.igv! < p.igv!, 'un descuento tiene que bajar tambien el IGV')
  assert.strictEqual(
    Math.round((conAjuste.baseImponible! + conAjuste.igv!) * 100) / 100,
    conAjuste.precioFinal,
    'base + IGV tiene que sumar exactamente el total que se cobra',
  )

  // Un pedido con solo el presupuesto: todo lo demas se rellena solo.
  const pedido = await payload.create({
    collection: 'pedidos',
    data: { presupuesto: p.id, estado: 'cotizado', comprobante: 'boleta', entrega: 'olva' },
    overrideAccess: true,
  })
  pedidos.push(pedido.id as number)

  assert.strictEqual(pedido.clienteNombre, 'Cliente de prueba')
  assert.strictEqual(pedido.clienteWhatsapp, '51999888777')
  assert.strictEqual(pedido.items?.length, 1, 'deberia traer una linea')
  assert.strictEqual(pedido.items?.[0].descripcion, 'Prueba de enlace')
  assert.strictEqual(pedido.items?.[0].cantidad, 2)
  assert.strictEqual(pedido.items?.[0].precioUnit, conAjuste.precioUnitario)
  // El envio del presupuesto era recojo, asi que la entrega se traduce
  // aunque el formulario llegara con "olva" puesto por defecto.
  assert.strictEqual(pedido.entrega, 'recojo')
  // Y el envio no se cobra dos veces: ya iba dentro del precio.
  assert.strictEqual(pedido.costoEnvio ?? 0, 0)
  assert.ok(pedido.token, 'y tiene su enlace de seguimiento')

  // Lo escrito a mano no se pisa al volver a guardar.
  const corregido = await payload.update({
    collection: 'pedidos',
    id: pedido.id,
    data: { clienteNombre: 'Nombre corregido' },
    overrideAccess: true,
  })
  assert.strictEqual(corregido.clienteNombre, 'Nombre corregido')
  const releido = await payload.update({
    collection: 'pedidos',
    id: pedido.id,
    data: { notasInternas: 'otra cosa' },
    overrideAccess: true,
  })
  assert.strictEqual(releido.clienteNombre, 'Nombre corregido', 'el hook no debe pisar lo corregido')

  // Y al editar, la entrega elegida a mano tampoco se pisa.
  const aMano = await payload.update({
    collection: 'pedidos',
    id: pedido.id,
    data: { entrega: 'feria' },
    overrideAccess: true,
  })
  assert.strictEqual(aMano.entrega, 'feria', 'editando manda lo que diga el panel')

  // Sin presupuesto, los datos siguen siendo obligatorios.
  await assert.rejects(
    payload.create({
      collection: 'pedidos',
      data: { estado: 'cotizado', comprobante: 'boleta', entrega: 'olva' },
      overrideAccess: true,
    }),
    'un pedido sin presupuesto y sin datos no deberia guardarse',
  )

  console.log('bien: el pedido se rellena desde su presupuesto')
} finally {
  for (const id of pedidos) await payload.delete({ collection: 'pedidos', id, overrideAccess: true })
  for (const id of presupuestos)
    await payload.delete({ collection: 'presupuestos', id, overrideAccess: true })
}
process.exit(0)
