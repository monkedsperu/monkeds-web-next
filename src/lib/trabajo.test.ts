/**
 * Comprobaciones de que parte del trabajo se hace.
 *
 *   npx tsx src/lib/trabajo.test.ts
 */
import assert from 'assert'
import { incluyeSegunTrabajo, trabajoDesdeServicio } from './trabajo'

// Lo que pidio por la web manda.
assert.strictEqual(trabajoDesdeServicio('impresion'), 'impresion')
assert.strictEqual(trabajoDesdeServicio('pintado'), 'pintado')
assert.strictEqual(trabajoDesdeServicio('figura'), 'completo')
// Lo que no sea una de esas tres es una pieza entera.
assert.strictEqual(trabajoDesdeServicio('modelado'), 'completo')
assert.strictEqual(trabajoDesdeServicio(null), 'completo')

const PLANTILLA = [
  { punto: 'Obtencion del modelo 3D', cuando: 'impresion' },
  { punto: 'Impresion en resina', cuando: 'impresion' },
  { punto: 'Limpieza y lijado', cuando: 'impresion' },
  { punto: 'Pintado a mano', cuando: 'pintado' },
  { punto: 'Base o peana', cuando: 'siempre' },
  { punto: 'Empaque protegido', cuando: 'siempre' },
]

const textos = (t: 'completo' | 'impresion' | 'pintado') =>
  incluyeSegunTrabajo(PLANTILLA, t).map((p) => p.punto)

// La pieza entera lleva todo.
assert.strictEqual(textos('completo').length, 6)

// Quien pinta el mismo no compra pintado.
const imp = textos('impresion')
assert.ok(!imp.includes('Pintado a mano'))
assert.ok(imp.includes('Impresion en resina'))
assert.ok(imp.includes('Empaque protegido'), 'lo de siempre se queda')
assert.strictEqual(imp.length, 5)

// Quien trae su figura no compra impresion.
const pin = textos('pintado')
assert.ok(!pin.includes('Impresion en resina'))
assert.ok(!pin.includes('Obtencion del modelo 3D'), 'ni el modelo: ya lo tiene')
assert.ok(pin.includes('Pintado a mano'))
assert.ok(pin.includes('Base o peana'))
assert.strictEqual(pin.length, 3)

// Un punto sin condicion aplica siempre, aunque falte el campo.
assert.strictEqual(incluyeSegunTrabajo([{ punto: 'x', cuando: null }], 'impresion').length, 1)
assert.strictEqual(incluyeSegunTrabajo(null, 'completo').length, 0)

console.log('bien: que incluye segun el trabajo')
