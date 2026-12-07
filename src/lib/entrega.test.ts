/**
 * Comprobaciones de la fecha de entrega y del cartel con pieza destacada.
 *
 *   npx tsx src/lib/entrega.test.ts
 */
import assert from 'assert'
import type { Aviso, Pieza } from '@/payload-types'
import { disponibilidad, plazoDe } from './formato'
import { datosAviso, vigente } from './aviso'

const pieza = (extra: Partial<Pieza> = {}) =>
  ({ modoVenta: 'encargo', plazoSemanas: 4, ...extra }) as Pieza

const HOY = new Date('2026-12-04T15:00:00-05:00')

// Sin fecha, el plazo de siempre.
assert.deepStrictEqual(plazoDe(pieza(), HOY), {
  corto: '4 sem',
  largo: '4 semanas',
  fechada: false,
})

// Con fecha por delante manda la fecha, y el mes va en minuscula.
assert.deepStrictEqual(plazoDe(pieza({ fechaEntrega: '2026-12-15T05:00:00.000Z' }), HOY), {
  corto: '15 dic',
  largo: '15 de diciembre',
  fechada: true,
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
  fechada: false,
})

/*
 * Y el cartel del catalogo tampoco anuncia una fecha vencida.
 *
 * Antes decia "Entrega 4 sem": `plazoDe` ya habia vuelto a las semanas,
 * pero el cartel miraba `p.fechaEntrega`, que sigue teniendo valor.
 */
assert.strictEqual(
  disponibilidad(pieza({ fechaEntrega: '2026-11-20T05:00:00.000Z' })).texto,
  'Por encargo · 4 sem',
)
assert.strictEqual(
  disponibilidad(pieza({ fechaEntrega: '2099-11-20T05:00:00.000Z' })).texto.startsWith('Entrega '),
  true,
  'una fecha por delante si se anuncia',
)

// La de hoy sigue valiendo aunque la hora guardada ya haya pasado.
assert.strictEqual(plazoDe(pieza({ fechaEntrega: '2026-12-04T05:00:00.000Z' }), HOY).corto, '4 dic')

// Una fecha corrupta no revienta la ficha.
assert.strictEqual(plazoDe(pieza({ fechaEntrega: 'no-es-una-fecha' }), HOY).largo, '4 semanas')

// ── El cartel ───────────────────────────────────────────────────────────
const base = {
  id: 7,
  tipo: 'descuento',
  titulo: 'Hola',
  mensaje: 'Que tal',
  donde: 'portada',
  retrasoSeg: 3,
  updatedAt: '2026-12-04T02:00:00.000Z',
  createdAt: '2026-12-01T02:00:00.000Z',
} as Aviso

// La version lleva id y fecha de cambio: un aviso nuevo, o uno corregido,
// le vuelve a salir a quien ya habia cerrado el anterior.
assert.strictEqual(datosAviso(base).version, '7-2026-12-04T02:00:00.000Z')

// Tipo descuento o info: el codigo sale, y no se inventa precio ni boton.
const conCodigo = datosAviso({ ...base, tipo: 'info', codigo: 'NAVIDAD20' } as Aviso)
assert.strictEqual(conCodigo.codigo, 'NAVIDAD20')
assert.strictEqual(conCodigo.precio, null)
assert.strictEqual(conCodigo.botonEnlace, null)

// Tipo pieza: foto, precio y boton salen de la pieza.
const laPieza = { id: 24, slug: 'la-mascara', modoVenta: 'encargo', precio: 380 } as Pieza
const conPieza = datosAviso({ ...base, tipo: 'pieza', pieza: laPieza } as Aviso)
assert.strictEqual(conPieza.botonTexto, 'Ver la pieza')
assert.strictEqual(conPieza.botonEnlace, '/pieza/la-mascara')
assert.strictEqual(conPieza.precio, 'S/ 380')

// Un codigo olvidado en un aviso que luego se cambio a tipo pieza no se cuela.
assert.strictEqual(
  datosAviso({ ...base, tipo: 'pieza', pieza: laPieza, codigo: 'VIEJO' } as Aviso).codigo,
  null,
)

// Lo escrito a mano pisa a lo de la pieza.
const pisado = datosAviso({
  ...base,
  tipo: 'pieza',
  pieza: laPieza,
  botonTexto: 'Lo quiero',
  botonEnlace: '/catalogo',
} as Aviso)
assert.strictEqual(pisado.botonTexto, 'Lo quiero')
assert.strictEqual(pisado.botonEnlace, '/catalogo')

// Una pieza sin precio publico no inventa una cifra.
assert.strictEqual(
  datosAviso({
    ...base,
    tipo: 'pieza',
    pieza: { id: 9, slug: 'x', modoVenta: 'cotizar', precio: 500 } as Pieza,
  } as Aviso).precio,
  null,
)

// -- Las fechas del aviso -----------------------------------------------
const EL_10 = new Date('2026-12-10T09:00:00-05:00')

// Sin fechas, siempre.
assert.ok(vigente(base, EL_10))

// Empieza hoy: sale desde el primer minuto del dia, no desde la hora que
// quedo guardada en la base.
assert.ok(vigente({ ...base, desde: '2026-12-10T05:00:00.000Z' } as Aviso, EL_10))
// Termina hoy: aguanta todo el dia.
assert.ok(vigente({ ...base, hasta: '2026-12-10T05:00:00.000Z' } as Aviso, EL_10))

// Fuera de ventana por los dos lados.
assert.ok(!vigente({ ...base, desde: '2026-12-11T05:00:00.000Z' } as Aviso, EL_10))
assert.ok(!vigente({ ...base, hasta: '2026-12-09T05:00:00.000Z' } as Aviso, EL_10))

// Ventana completa.
const feria = { ...base, desde: '2026-12-05T05:00:00.000Z', hasta: '2026-12-15T05:00:00.000Z' }
assert.ok(vigente(feria as Aviso, EL_10))
assert.ok(!vigente(feria as Aviso, new Date('2026-12-20T09:00:00-05:00')))

// Una fecha corrupta no apaga el aviso ni revienta la portada.
assert.ok(vigente({ ...base, desde: 'cualquier cosa' } as Aviso, EL_10))

console.log('bien: entrega, tipos de aviso y fechas')
