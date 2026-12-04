/**
 * Comprobaciones del calculador de escalas.
 *
 *   npx tsx src/lib/escalas.test.ts
 */
import assert from 'assert'
import { alturaRealDesdeSTL, parsearEscalas, tablaEscalas } from './escalas'

// -- Como se escriba la lista ------------------------------------------
assert.deepStrictEqual(parsearEscalas('4, 6, 8'), [4, 6, 8])
assert.deepStrictEqual(parsearEscalas('1:4, 1:6'), [4, 6])
assert.deepStrictEqual(parsearEscalas('1/4; 1/6'), [4, 6])
// Ordena y no repite: la lista la teclea una persona.
assert.deepStrictEqual(parsearEscalas('10, 4, 6, 4'), [4, 6, 10])
// Lo que no es una escala se cae, sin tumbar el resto.
assert.deepStrictEqual(parsearEscalas('4, basura, 0, -6, 8'), [4, 8])
assert.deepStrictEqual(parsearEscalas(''), [])
assert.deepStrictEqual(parsearEscalas(null), [])
// Media escala existe: los bustos 1:1.5 o las 1:2.5.
assert.deepStrictEqual(parsearEscalas('1.5, 2.5'), [1.5, 2.5])

// -- La tabla ----------------------------------------------------------
// Un humano de 1.80 con un STL en 1:4.
const t = tablaEscalas(180, 4, [4, 6, 8, 10])
const por = (e: number) => t.find((f) => f.escala === e)!

// Alturas: 180 entre la escala.
assert.strictEqual(por(4).alturaCm, 45)
assert.strictEqual(por(6).alturaCm, 30)
assert.strictEqual(por(10).alturaCm, 18)

// La escala que ya tienes se queda al 100%: no se toca.
assert.strictEqual(por(4).porcentaje, 100)
assert.strictEqual(por(4).volumen, 1)

// De 1:4 a 1:6 se encoge a 4/6 = 66.67%.
assert.strictEqual(por(6).porcentaje, 66.67)
// De 1:4 a 1:8, justo la mitad.
assert.strictEqual(por(8).porcentaje, 50)
// Y a 1:10, 40%.
assert.strictEqual(por(10).porcentaje, 40)

// El volumen va al cubo: a la mitad de alto, un octavo de resina.
assert.strictEqual(por(8).volumen, 0.125)
assert.strictEqual(por(10).volumen, 0.064)

// Tambien hacia arriba: de 1:8 a 1:4 se duplica, 200%, y ocho veces la resina.
const subir = tablaEscalas(180, 8, [4])
assert.strictEqual(subir[0].porcentaje, 200)
assert.strictEqual(subir[0].volumen, 8)

// Sin STL de partida la altura sigue valiendo; el porcentaje no se inventa.
const sinOrigen = tablaEscalas(180, 0, [6])
assert.strictEqual(sinOrigen[0].alturaCm, 30)
assert.strictEqual(sinOrigen[0].porcentaje, 0)

// Una altura sin rellenar no revienta la tabla ni escribe NaN en pantalla.
const sinAltura = tablaEscalas(0, 4, [6])
assert.strictEqual(sinAltura[0].alturaCm, 0)
assert.strictEqual(sinAltura[0].porcentaje, 66.67)

// -- Entrar por lo que mide el STL -------------------------------------
// Un busto de 24 cm que viene en 1:6 es un personaje de 1.44 m.
assert.strictEqual(alturaRealDesdeSTL(24, 6), 144)
assert.strictEqual(alturaRealDesdeSTL(45, 4), 180)
// Y da igual por donde entres: la tabla sale igual.
assert.strictEqual(tablaEscalas(alturaRealDesdeSTL(45, 4), 4, [6])[0].alturaCm, 30)
// Sin datos no se inventa un numero.
assert.strictEqual(alturaRealDesdeSTL(0, 6), 0)
assert.strictEqual(alturaRealDesdeSTL(24, 0), 0)

console.log('bien: escalas')
