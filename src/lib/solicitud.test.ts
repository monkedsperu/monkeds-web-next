/**
 * Comprobaciones del rango ofrecido y de la alarma.
 *
 *   npx tsx src/lib/solicitud.test.ts
 */
import assert from 'assert'
import { encaje, rangoOfrecido } from './solicitud'

// Las columnas mandan cuando estan.
assert.deepStrictEqual(rangoOfrecido({ estimadoDesde: 450, estimadoHasta: 520 }), {
  desde: 450,
  hasta: 520,
})

// Sin columnas se saca del mensaje, que es como estan las peticiones viejas.
const mensaje = [
  'Hola Monkeds, arme esta cotizacion en la web:',
  '- Personajes: 1',
  '- Escala: 1/6 - personaje ~30 cm',
  '- Estimado: S/ 627 \u2013 S/ 733',
].join('\n')
assert.deepStrictEqual(rangoOfrecido({ mensaje }), { desde: 627, hasta: 733 })

// Los tres guiones que puede escribir cualquiera.
assert.deepStrictEqual(rangoOfrecido({ mensaje: 'Estimado: S/ 100 - S/ 200' }), {
  desde: 100,
  hasta: 200,
})
assert.deepStrictEqual(rangoOfrecido({ mensaje: 'Estimado: S/ 100 \u2014 S/ 200' }), {
  desde: 100,
  hasta: 200,
})

// Miles con punto y centimos con coma, que es como escribe es-PE.
assert.deepStrictEqual(rangoOfrecido({ mensaje: 'Estimado: S/ 1.200 - S/ 1.450' }), {
  desde: 1200,
  hasta: 1450,
})

// Si vinieran al reves, se ordenan.
assert.deepStrictEqual(rangoOfrecido({ mensaje: 'Estimado: S/ 500 - S/ 300' }), {
  desde: 300,
  hasta: 500,
})

// Sin nada que leer, nada que inventar.
assert.strictEqual(rangoOfrecido({ mensaje: 'Hola, quiero una figura' }), null)
assert.strictEqual(rangoOfrecido(null), null)
assert.strictEqual(rangoOfrecido({ estimadoDesde: 0, estimadoHasta: 0 }), null)

// -- La alarma ----------------------------------------------------------
const r = { desde: 627, hasta: 733 }

assert.strictEqual(encaje(680, r)!.nivel, 'bien')
assert.strictEqual(encaje(627, r)!.nivel, 'bien')
assert.strictEqual(encaje(733, r)!.nivel, 'bien')

// Un poco fuera es un aviso; muy fuera es una alarma.
assert.strictEqual(encaje(600, r)!.nivel, 'aviso')
assert.strictEqual(encaje(780, r)!.nivel, 'aviso')
// 378 contra 627-733 es el caso real que lo motivo: 40% por debajo.
const bajo = encaje(378, r)!
assert.strictEqual(bajo.nivel, 'alarma')
assert.ok(bajo.texto.includes('40%'), bajo.texto)
assert.strictEqual(encaje(1000, r)!.nivel, 'alarma')

// Sin precio todavia no se avisa de nada.
assert.strictEqual(encaje(0, r), null)

console.log('bien: rango ofrecido y alarma')
