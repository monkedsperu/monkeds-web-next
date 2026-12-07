/**
 * Una actualizacion parcial no debe borrar el dinero ni rotar el enlace.
 *
 * Nacio de un fallo real y reproducido: Payload solo pasa a beforeChange
 * los campos que llegaron en la peticion. Pedidos.afterChange manda
 * { estado: 'aceptada' } a la cotizacion al nacer, y eso dejaba la
 * cotizacion del cliente en S/ 0 con un token nuevo, o sea con el enlace
 * que ya tenia en su WhatsApp roto.
 *
 * No toca la base: invoca los hooks directamente con un originalDoc de
 * mentira, que es justo lo que Payload les da.
 *
 *   npx tsx tests/hooks-parciales.check.ts
 */
import assert from 'assert'
import { Cotizaciones } from '../src/collections/Cotizaciones'
import { Pedidos } from '../src/collections/Pedidos'
import { Presupuestos } from '../src/collections/Presupuestos'

/* eslint-disable @typescript-eslint/no-explicit-any */

const req: any = {
  payload: {
    findGlobal: async ({ slug }: { slug: string }) =>
      slug === 'costos'
        ? { pctIgv: 18, pctRenta: 1.5, incluye: [], precioResinaKg: 120, precioFilamentoKg: 80 }
        : { escalas: [], bases: [], acabados: [], extras: [], envios: [] },
  },
}

const correr = async (coleccion: any, data: any, originalDoc: any) => {
  let salida = data
  for (const hook of coleccion.hooks?.beforeChange ?? []) {
    salida = (await hook({ data: salida, originalDoc, req, operation: 'update', collection: coleccion, context: {} })) ?? salida
  }
  return salida
}

// ---------- Cotizacion ----------
const cotizacion = {
  id: 7,
  token: 'ABCD1234',
  precioBase: 1200,
  ajuste: -50,
  total: 1150,
  cantidad: 2,
  titulo: 'Jinx 1/6',
  cliente: 'Edgar Medina',
  createdAt: '2026-12-01T10:00:00.000Z',
}

{
  const r = await correr(Cotizaciones, { estado: 'aceptada' }, cotizacion)
  assert.equal(r.total, 1150, 'el total de la cotizacion se borro en una actualizacion parcial')
  assert.equal(r.subtotal, 974.58)
  assert.equal(r.igv, 175.42)
  assert.equal(r.subtotal + r.igv, r.total, 'subtotal + IGV tiene que dar el total')
  assert.equal(r.precioUnitario, 575, 'el precio unitario se calculo sobre cantidad 1')
  assert.equal(r.token, undefined, 'no debe tocar el token: el enlace ya esta enviado')
  assert.ok(r.etiqueta.includes('S/ 1,150'), `la etiqueta quedo "${r.etiqueta}"`)
}

// Y un cambio de precio de verdad si tiene que recalcular.
{
  const r = await correr(Cotizaciones, { ajuste: 0 }, cotizacion)
  assert.equal(r.total, 1200, 'quitar el ajuste tiene que subir el total')
}

// Al crear no hay originalDoc: el token se genera.
{
  const r = await correr(Cotizaciones, { precioBase: 500, cantidad: 1 }, undefined)
  assert.equal(r.total, 500)
  assert.match(r.token, /^[0-9A-HJKMNP-TV-Z]{8}$/, 'un pedido nuevo necesita su codigo')
}

// ---------- Pedido ----------
const pedido = {
  id: 4,
  token: 'WXYZ5678',
  items: [{ cantidad: 2, precioUnit: 600 }],
  costoEnvio: 20,
  adelantoPct: 50,
  clienteNombre: 'Edgar Medina',
  semanas: 4,
  createdAt: '2026-12-01T10:00:00.000Z',
}

{
  const r = await correr(Pedidos, { estado: 'pintado' }, pedido)
  assert.equal(r.subtotal, 1200, 'el subtotal del pedido se borro')
  assert.equal(r.total, 1220, 'el total del pedido se borro')
  assert.equal(r.adelantoMonto, 610)
  assert.equal(r.saldo, 610)
  assert.equal(r.token, undefined, 'no debe tocar el token de seguimiento')
}

// ---------- Presupuesto ----------
const presupuesto = {
  id: 9,
  token: 'QRST9012',
  gramosResina: 300,
  horasResina: 12,
  horasTrabajo: 6,
  tamano: 'mediana',
  trabajo: 'completo',
  cantidad: 1,
  titulo: 'Jinx 1/6',
  cliente: 'Edgar Medina',
  createdAt: '2026-12-01T10:00:00.000Z',
}

{
  const completo = await correr(Presupuestos, {}, presupuesto)
  const parcial = await correr(Presupuestos, { cliente: 'Otro nombre' }, presupuesto)
  assert.ok(completo.precioFinal > 0, 'el presupuesto de referencia salio en cero')
  assert.equal(
    parcial.precioFinal,
    completo.precioFinal,
    'cambiar solo el nombre recalculo el presupuesto desde cero',
  )
  assert.equal(parcial.token, undefined, 'no debe tocar el token del presupuesto')
}

console.log('OK — una actualizacion parcial conserva el dinero y el enlace (3 colecciones)')
