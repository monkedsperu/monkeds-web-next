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
