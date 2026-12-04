/**
 * Comprobaciones de la fecha de entrega y del cartel con pieza destacada.
 *
 *   npx tsx src/lib/entrega.test.ts
 */
import assert from 'assert'
import type { Aviso, Pieza } from '@/payload-types'
import { plazoDe } from './formato'
import { datosAviso } from './aviso'

const pieza = (extra: Partial<Pieza> = {}) =>
  ({ modoVenta: 'encargo', plazoSemanas: 4, ...extra }) as Pieza

const HOY = new Date('2026-12-04T15:00:00-05:00')

// Sin fecha, el plazo de siempre.
assert.deepStrictEqual(plazoDe(pieza(), HOY), { corto: '4 sem', largo: '4 semanas' })

// Con fecha por delante manda la fecha, y el mes va en minuscula.
assert.deepStrictEqual(plazoDe(pieza({ fechaEntrega: '2026-12-15T05:00:00.000Z' }), HOY), {
  corto: '15 dic',
  largo: '15 de diciembre',
})

// De otro anyo se dice el anyo, que en enero "3 de enero" es ambiguo.
assert.strictEqual(
  plazoDe(pieza({ fechaEntrega: '2027-01-03T05:00:00.000Z' }), HOY).largo,
  '3 de enero de 2027',
)

// Una fecha ya pasada no se anuncia: vuelve al plazo en semanas.
assert.deepStrictEqual(plazoDe(pieza({ fechaEntrega: '2026-11-20T05:00:00.000Z' }), HOY), {
  corto: '4 sem',
  largo: '4 semanas',
})

// La de hoy sigue valiendo aunque la hora guardada ya haya pasado.
assert.strictEqual(plazoDe(pieza({ fechaEntrega: '2026-12-04T05:00:00.000Z' }), HOY).corto, '4 dic')

// Una fecha corrupta no revienta la ficha.
assert.strictEqual(plazoDe(pieza({ fechaEntrega: 'no-es-una-fecha' }), HOY).largo, '4 semanas')

// ── El cartel ───────────────────────────────────────────────────────────
const base = {
  version: 'aviso-1',
  titulo: 'Hola',
  mensaje: 'Que tal',
  donde: 'portada',
  retrasoSeg: 3,
} as Aviso

// Sin pieza destacada se queda como estaba.
const simple = datosAviso(base)
assert.strictEqual(simple.version, 'aviso-1')
assert.strictEqual(simple.botonEnlace, null)
assert.strictEqual(simple.precio, null)

// Con pieza: boton, enlace y precio salen solos, y la version cambia para
// que vuelva a verlo quien ya habia cerrado el cartel anterior.
const conPieza = datosAviso({
  ...base,
  pieza: { id: 24, slug: 'la-mascara', modoVenta: 'encargo', precio: 380 } as Pieza,
} as Aviso)
assert.strictEqual(conPieza.version, 'aviso-1-24')
assert.strictEqual(conPieza.botonTexto, 'Ver la pieza')
assert.strictEqual(conPieza.botonEnlace, '/pieza/la-mascara')
assert.strictEqual(conPieza.precio, 'S/ 380')

// Lo escrito a mano pisa a lo de la pieza.
const pisado = datosAviso({
  ...base,
  botonTexto: 'Lo quiero',
  botonEnlace: '/catalogo',
  pieza: { id: 24, slug: 'la-mascara', modoVenta: 'encargo', precio: 380 } as Pieza,
} as Aviso)
assert.strictEqual(pisado.botonTexto, 'Lo quiero')
assert.strictEqual(pisado.botonEnlace, '/catalogo')

// Una pieza sin precio publico no inventa una cifra.
const sinPrecio = datosAviso({
  ...base,
  pieza: { id: 9, slug: 'x', modoVenta: 'cotizar', precio: 500 } as Pieza,
} as Aviso)
assert.strictEqual(sinPrecio.precio, null)

console.log('bien: entrega y cartel')
