/**
 * Comprobaciones de las cuentas del tablero.
 *
 *   npx tsx src/lib/tablero.test.ts
 */
import assert from 'assert'
import { pagadoDe, resumirPedidos } from './tablero'

const HOY = new Date('2026-12-10T09:00:00-05:00')

// Un pedido en el taller, medio cobrado.
const enTaller = {
  estado: 'pintado',
  total: 1000,
  igv: 150,
  renta: 13,
  coste: 500,
  fechaEntrega: '2027-01-05T05:00:00.000Z',
  pagos: [{ monto: 500, fecha: '2026-12-02' }],
}

// Uno terminado el mes pasado, cobrado del todo este mes.
const entregado = {
  estado: 'entregado',
  total: 800,
  igv: 120,
  renta: 10,
  coste: 400,
  pagos: [
    { monto: 400, fecha: '2026-11-20' },
    { monto: 400, fecha: '2026-12-05' },
  ],
}

// Uno esperando el adelanto y ya atrasado.
const atrasado = {
  estado: 'adelanto_pendiente',
  total: 600,
  igv: 90,
  renta: 8,
  coste: 300,
  fechaEntrega: '2026-12-01T05:00:00.000Z',
  pagos: [],
}

const r = resumirPedidos([enTaller, entregado, atrasado], HOY)

// Cobrado del mes: cuenta los pagos de diciembre, vengan de donde vengan.
// Los 400 de noviembre del entregado no entran.
assert.strictEqual(r.cobradoMes, 900)

// Lo abierto no incluye al entregado.
assert.strictEqual(r.ventaAbierta, 1600)
assert.strictEqual(r.costeAbierto, 800)
// Por cobrar: 500 que faltan del primero y los 600 enteros del tercero.
assert.strictEqual(r.porCobrar, 1100)

// La ganancia descuenta coste e impuestos: 1600 - 800 - (150+13+90+8).
assert.strictEqual(r.gananciaAbierta, 539)
assert.strictEqual(r.margen, 34)

// Los contadores.
assert.strictEqual(r.enTaller, 1)
assert.strictEqual(r.sinAdelanto, 1)
assert.strictEqual(r.atrasados, 1)

// Un pedido entregado no cuenta como atrasado aunque su fecha pasara.
const soloEntregado = resumirPedidos(
  [{ ...entregado, fechaEntrega: '2026-01-01T05:00:00.000Z' }],
  HOY,
)
assert.strictEqual(soloEntregado.atrasados, 0)
assert.strictEqual(soloEntregado.ventaAbierta, 0)

// Sin pedidos no se divide entre cero.
const vacio = resumirPedidos([], HOY)
assert.strictEqual(vacio.margen, 0)
assert.strictEqual(vacio.gananciaAbierta, 0)

// Cobrar de mas no deja el pendiente en negativo.
assert.strictEqual(
  resumirPedidos([{ estado: 'listo', total: 100, pagos: [{ monto: 150, fecha: '2026-12-01' }] }], HOY)
    .porCobrar,
  0,
)

// Una fecha de pago corrupta no tumba la suma del mes.
assert.strictEqual(
  resumirPedidos([{ estado: 'listo', total: 100, pagos: [{ monto: 50, fecha: 'ayer' }] }], HOY)
    .cobradoMes,
  0,
)

assert.strictEqual(pagadoDe({ estado: 'listo', pagos: [{ monto: 10 }, { monto: 5.5 }] }), 15.5)

console.log('bien: las cuentas del tablero')
