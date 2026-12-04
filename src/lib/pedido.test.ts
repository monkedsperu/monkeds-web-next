/**
 * Comprobaciones de la linea de seguimiento.
 *
 *   npx tsx src/lib/pedido.test.ts
 */
import assert from 'assert'
import { ETAPAS, etapasDe } from './pedido'

const valores = (p: { etapas?: string[] | null; estado: string }) =>
  etapasDe(p).map((e) => e.valor)

// Son ocho y en orden: de esperar el adelanto a entregado.
assert.strictEqual(ETAPAS.length, 8)
assert.strictEqual(ETAPAS[0].valor, 'adelanto_pendiente')
assert.strictEqual(ETAPAS[7].valor, 'entregado')
// Sin el "1. " del panel: eso es para ordenar el desplegable, no para el cliente.
assert.strictEqual(ETAPAS[0].texto, 'Esperando adelanto')

// Un pedido sin etapas elegidas las recorre todas. Es el caso de los
// pedidos anteriores a este campo: no pueden quedarse sin linea.
assert.deepStrictEqual(valores({ estado: 'pintado' }).length, 8)
assert.deepStrictEqual(valores({ etapas: [], estado: 'pintado' }).length, 8)
assert.deepStrictEqual(valores({ etapas: null, estado: 'pintado' }).length, 8)

// Una pieza impresa de un STL que ya existia no pasa por modelado.
const sinModelado = valores({
  etapas: ['adelanto_pendiente', 'impresion', 'imprimado', 'pintado', 'listo', 'enviado', 'entregado'],
  estado: 'pintado',
})
assert.ok(!sinModelado.includes('modelado'), 'modelado no deberia salir')
assert.strictEqual(sinModelado.length, 7)
// Y las que quedan conservan el orden del proceso.
assert.deepStrictEqual(sinModelado.slice(0, 3), ['adelanto_pendiente', 'impresion', 'imprimado'])

// La etapa actual se cuela aunque este desmarcada: sin ella la linea no
// tendria punto actual y el cliente no sabria donde esta su pieza.
const incoherente = valores({ etapas: ['impresion', 'entregado'], estado: 'pintado' })
assert.deepStrictEqual(incoherente, ['impresion', 'pintado', 'entregado'])

// Y el indice de la etapa actual se calcula sobre la lista ya filtrada,
// que es de donde venia el fallo: con la lista completa, "En modelado"
// caia antes de la actual y se pintaba como hecha.
const lista = etapasDe({ etapas: ['impresion', 'pintado'], estado: 'pintado' })
assert.strictEqual(lista.findIndex((e) => e.valor === 'pintado'), 1)

console.log('bien: la linea de seguimiento solo enseña las etapas del pedido')

// ── La fecha de entrega ─────────────────────────────────────────────────
import { comoVaLaEntrega, entregaEstimada, fechaDelAdelanto } from './entrega-pedido'

// El adelanto es el que arranca el reloj. Un pago de saldo no cuenta.
assert.strictEqual(
  fechaDelAdelanto([{ concepto: 'saldo', fecha: '2026-12-01' }]),
  null,
)
assert.strictEqual(
  fechaDelAdelanto([
    { concepto: 'saldo', fecha: '2026-12-20' },
    { concepto: 'adelanto', fecha: '2026-12-01' },
  ]),
  '2026-12-01',
)
// Pagar todo de golpe tambien arranca el reloj.
assert.strictEqual(fechaDelAdelanto([{ concepto: 'completo', fecha: '2026-12-02' }]), '2026-12-02')
assert.strictEqual(fechaDelAdelanto([]), null)
assert.strictEqual(fechaDelAdelanto(null), null)

// Cuatro semanas son veintiocho dias.
const entrega = entregaEstimada(4, '2026-12-04T00:00:00.000Z')!
assert.strictEqual(entrega.toISOString().slice(0, 10), '2027-01-01')
// Sin adelanto no hay fecha que dar.
assert.strictEqual(entregaEstimada(4, null), null)
assert.strictEqual(entregaEstimada(0, '2026-12-04'), null)

// Lo que se le dice al cliente.
const HOY = new Date('2026-12-10T09:00:00-05:00')

// Sin adelanto todavia: el plazo, no una fecha inventada.
assert.deepStrictEqual(comoVaLaEntrega({ semanas: 4, estado: 'adelanto_pendiente' }, HOY), {
  tipo: 'sin-adelanto',
  semanas: 4,
})

// Con fecha por delante, la fecha.
const porVenir = comoVaLaEntrega(
  { semanas: 4, fechaEntrega: '2027-01-01T00:00:00.000Z', estado: 'pintado' },
  HOY,
)!
assert.strictEqual(porVenir.tipo, 'estimada')

// La de hoy todavia vale: se cumple hasta medianoche.
assert.strictEqual(
  comoVaLaEntrega({ fechaEntrega: '2026-12-10T05:00:00.000Z', estado: 'pintado' }, HOY)!.tipo,
  'estimada',
)

// Pasada y sin entregar: no se enseña como si nada.
assert.strictEqual(
  comoVaLaEntrega({ fechaEntrega: '2026-12-01T05:00:00.000Z', estado: 'pintado' }, HOY)!.tipo,
  'vencida',
)

// Ya entregado o cancelado, no se habla de plazos.
assert.strictEqual(
  comoVaLaEntrega({ fechaEntrega: '2026-12-01', estado: 'entregado' }, HOY),
  null,
)
assert.strictEqual(comoVaLaEntrega({ semanas: 4, estado: 'cancelado' }, HOY), null)

console.log('bien: la fecha de entrega se cuenta desde el adelanto')
