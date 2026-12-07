/**
 * Comprobaciones de la agenda del taller.
 *
 *   npx tsx src/lib/agenda.test.ts
 */
import assert from 'assert'
import { cargaPorSemana, lunesDe, primerHueco, semanasPasadas, type TrabajoMin } from './agenda'

const cap = { mano: 25, maquina: 100 }
// Un miercoles, para que el lunes de la semana no sea el mismo dia.
const HOY = new Date('2027-01-13T10:00:00')

const trabajo = (extra: Partial<TrabajoMin> = {}): TrabajoMin => ({
  id: 1,
  etiqueta: 'MK-0001 · Ana',
  estado: 'modelado',
  fechaEntrega: null,
  horasMano: 0,
  horasMaquina: 0,
  ...extra,
})

// ── El lunes de la semana ────────────────────────────────────────────────
assert.strictEqual(lunesDe(HOY).getDay(), 1)
assert.strictEqual(lunesDe(new Date('2027-01-11T23:00:00')).getDate(), 11) // ya es lunes
// El domingo pertenece a la semana que acaba, no a la que empieza.
assert.strictEqual(lunesDe(new Date('2027-01-17T12:00:00')).getDate(), 11)
assert.strictEqual(lunesDe(new Date('2027-01-18T12:00:00')).getDate(), 18)

// ── Reparto ─────────────────────────────────────────────────────────────
// Sin fecha de entrega todo cae en la semana en curso: no hay donde ponerlo.
let s = cargaPorSemana([trabajo({ horasMano: 10 })], 4, HOY)
assert.strictEqual(s[0]!.mano, 10)
assert.strictEqual(s[1]!.mano, 0)

// Con fecha a tres semanas, repartido entre las cuatro semanas que ocupa.
s = cargaPorSemana([trabajo({ horasMano: 12, fechaEntrega: '2027-02-05' })], 6, HOY)
assert.strictEqual(s[0]!.mano, 3)
assert.strictEqual(s[3]!.mano, 3)
assert.strictEqual(s[4]!.mano, 0)
assert.strictEqual(s.reduce((a, x) => a + x.mano, 0), 12) // nada se pierde

// Una entrega pasada no se reparte hacia atras: cae entera en esta semana.
s = cargaPorSemana([trabajo({ horasMano: 8, fechaEntrega: '2026-11-01' })], 4, HOY)
assert.strictEqual(s[0]!.mano, 8)

// Una fecha mas alla de la ventana se reparte por toda la ventana, no se sale.
s = cargaPorSemana([trabajo({ horasMano: 20, fechaEntrega: '2028-01-01' })], 4, HOY)
assert.strictEqual(s.length, 4)
assert.strictEqual(s[3]!.mano, 5)

// ── Que horas quedan segun la etapa ─────────────────────────────────────
const conHoras = (estado: string) =>
  cargaPorSemana([trabajo({ estado, horasMano: 10, horasMaquina: 30 })], 2, HOY)[0]!

// Sin empezar: todo pendiente.
assert.strictEqual(conHoras('cotizado').maquina, 30)
assert.strictEqual(conHoras('cotizado').mano, 10)
// Imprimiendo: la maquina sigue ocupada.
assert.strictEqual(conHoras('impresion').maquina, 30)
// Ya salio de la maquina: la impresora queda libre, tus manos no.
assert.strictEqual(conHoras('imprimado').maquina, 0)
assert.strictEqual(conHoras('imprimado').mano, 10)
assert.strictEqual(conHoras('pintado').maquina, 0)
// Listo, enviado, entregado o cancelado: no es trabajo por delante.
for (const estado of ['listo', 'enviado', 'entregado', 'cancelado']) {
  assert.strictEqual(conHoras(estado).mano, 0, estado)
  assert.strictEqual(conHoras(estado).maquina, 0, estado)
}

// ── El primer hueco ─────────────────────────────────────────────────────
// Taller vacio: cabe esta semana.
let h = primerHueco(cargaPorSemana([], 10, HOY), 10, 20, cap)
assert.strictEqual(h.semanas, 1)
assert.strictEqual(h.hayCola, false)
assert.strictEqual(h.fecha?.getDay(), 0) // un domingo

// Dos semanas llenas de trabajo tuyo: un encargo de 20 horas espera.
const lleno = [
  trabajo({ id: 2, horasMano: 50, fechaEntrega: '2027-01-24' }), // 25 h/semana x 2
]
h = primerHueco(cargaPorSemana(lleno, 10, HOY), 20, 0, cap)
assert.strictEqual(h.hayCola, true)
assert.ok(h.semanas! >= 3, `esperaba al menos 3 semanas, salio ${h.semanas}`)

// La impresora es un cuello aparte: con las manos libres pero la maquina
// tomada, la fecha la manda la maquina.
const maquinaTomada = [trabajo({ id: 3, horasMaquina: 200, fechaEntrega: '2027-01-17' })]
h = primerHueco(cargaPorSemana(maquinaTomada, 10, HOY), 1, 150, cap)
assert.ok(h.semanas! >= 3, `la maquina deberia empujar la fecha, salio ${h.semanas}`)
// Y el mismo taller acepta ya mismo un trabajo que no usa impresora.
assert.strictEqual(primerHueco(cargaPorSemana(maquinaTomada, 10, HOY), 5, 0, cap).semanas, 1)

// Lo que no cabe en la ventana no se inventa una fecha.
h = primerHueco(cargaPorSemana([], 10, HOY), 10000, 0, cap)
assert.strictEqual(h.fecha, null)
assert.strictEqual(h.semanas, null)

// ── Semanas pasadas de carga ────────────────────────────────────────────
assert.strictEqual(semanasPasadas(cargaPorSemana([], 10, HOY), cap), 0)
// 60 horas tuyas en una sola semana, con 25 de capacidad.
const reventada = cargaPorSemana([trabajo({ horasMano: 60 })], 10, HOY)
assert.strictEqual(semanasPasadas(reventada, cap), 1)

console.log('OK — agenda del taller: reparto, etapas, primer hueco y sobrecarga')
