/**
 * Comprobaciones del rinde por hora.
 *
 *   npx tsx src/lib/rinde.test.ts
 */
import assert from 'assert'
import { medianaDe, queFue, rindePorTrabajo, type TrabajoRinde } from './rinde'

const base: TrabajoRinde = {
  id: 1,
  etiqueta: 'MK-0001 · Ana',
  pieza: 'Busto Jinx',
  estado: 'entregado',
  tamano: 'chica',
  trabajo: 'completo',
  horasMano: 10,
  total: 1000,
  coste: 400,
  igv: 100,
  renta: 0,
}

// ── Lo que queda, y por hora ──────────────────────────────────────────────
// 1000 - 400 de coste - 100 de IGV = 500 en diez horas = 50 la hora.
{
  const { filas } = rindePorTrabajo([base])
  assert.strictEqual(filas.length, 1)
  assert.strictEqual(filas[0]!.quedo, 500)
  assert.strictEqual(filas[0]!.porHora, 50)
}

// Los impuestos no son tuyos: con el IGV dentro saldria 60 la hora, y
// decidir con ese numero es decidir con el dinero de SUNAT.
{
  const { filas } = rindePorTrabajo([{ ...base, igv: 100, renta: 50 }])
  assert.strictEqual(filas[0]!.quedo, 450)
  assert.strictEqual(filas[0]!.porHora, 45)
}

// ── Solo los entregados ───────────────────────────────────────────────────
// Lo que esta en la mesa no se mide: el trabajo no termino y el dinero
// tampoco entro entero.
for (const estado of ['cotizado', 'pintado', 'listo', 'enviado', 'cancelado']) {
  const { filas, sinMedir } = rindePorTrabajo([{ ...base, estado }])
  assert.strictEqual(filas.length, 0, estado)
  // Ni cuenta como "sin medir": simplemente todavia no le toca.
  assert.strictEqual(sinMedir, 0, estado)
}

// ── Lo que no se puede medir se cuenta, no desaparece ─────────────────────
// Sin horas no hay division; sin coste, "lo que queda" seria todo el precio.
// Las dos cosas vienen del presupuesto, asi que un pedido escrito a mano
// sale de la tabla pero se dice cuantos son.
{
  const { filas, sinMedir, mediana } = rindePorTrabajo([
    { ...base, horasMano: 0 },
    { ...base, id: 2, coste: null },
    { ...base, id: 3, horasMano: 10, coste: undefined },
  ])
  assert.strictEqual(filas.length, 0)
  assert.strictEqual(sinMedir, 3)
  assert.strictEqual(mediana, null)
}

// Un coste de cero es un coste conocido, no un dato que falta.
{
  const { filas, sinMedir } = rindePorTrabajo([{ ...base, coste: 0, igv: 0 }])
  assert.strictEqual(sinMedir, 0)
  assert.strictEqual(filas[0]!.porHora, 100)
}

// ── El orden es el que decide ─────────────────────────────────────────────
// De mejor a peor por hora, aunque el total diga lo contrario: el grande
// deja mas dinero y rinde la mitad.
{
  const grande: TrabajoRinde = {
    ...base,
    id: 2,
    pieza: 'Diorama',
    tamano: 'grande',
    horasMano: 40,
    total: 3000,
    coste: 1200,
    igv: 200,
  }
  const { filas } = rindePorTrabajo([grande, base])
  assert.deepStrictEqual(
    filas.map((f) => f.pieza),
    ['Busto Jinx', 'Diorama'],
  )
  // 3000 - 1200 - 200 = 1600 en cuarenta horas.
  assert.strictEqual(filas[1]!.quedo, 1600)
  assert.strictEqual(filas[1]!.porHora, 40)
}

// Un trabajo que te costo dinero sale al final, en negativo, no escondido.
{
  const { filas } = rindePorTrabajo([base, { ...base, id: 2, total: 300, coste: 400, igv: 0 }])
  assert.strictEqual(filas[1]!.porHora, -10)
}

// ── Que fue ───────────────────────────────────────────────────────────────
assert.strictEqual(queFue('completo', 'grande'), 'La pieza entera · Grande')
// Falta uno: se junta lo que hay, sin el separador suelto.
assert.strictEqual(queFue('pintado', null), 'Solo pintado')
assert.strictEqual(queFue(null, 'mediana'), 'Mediana')
assert.strictEqual(queFue(null, null), 'Sin presupuesto')
// Un valor que no conozco sale tal cual, no a un cajon de "otros".
assert.strictEqual(queFue('retoque', null), 'retoque')

// ── La mediana, no el promedio ────────────────────────────────────────────
assert.strictEqual(medianaDe([]), null)
assert.strictEqual(medianaDe([7]), 7)
assert.strictEqual(medianaDe([10, 20]), 15)
assert.strictEqual(medianaDe([30, 10, 20]), 20)
// El que no esta ordenado tampoco la rompe.
assert.strictEqual(medianaDe([5, 1, 9, 3]), 4)
// Un encargo redondo no levanta la mediana: el promedio de estos cinco es
// 68 y la mediana 20, que es lo que pasa en un trabajo normal.
assert.strictEqual(medianaDe([10, 15, 20, 25, 270]), 20)

// La mediana que sale del calculo es la de las filas medibles.
{
  const uno = { ...base, horasMano: 10, total: 1000, coste: 400, igv: 100 } // 50
  const dos = { ...base, id: 2, horasMano: 10, total: 600, coste: 400, igv: 0 } // 20
  const tres = { ...base, id: 3, horasMano: 10, total: 500, coste: 400, igv: 0 } // 10
  assert.strictEqual(rindePorTrabajo([uno, dos, tres]).mediana, 20)
}

// ── Las horas llegan ya multiplicadas ─────────────────────────────────────
// Quien llama multiplica por las unidades del encargo (lo hace el tablero,
// igual que para la agenda). Aqui solo se divide por lo que llego.
{
  const { filas } = rindePorTrabajo([{ ...base, horasMano: 50, total: 5000, coste: 2000, igv: 500 }])
  assert.strictEqual(filas[0]!.porHora, 50)
}

// Sin nada que medir no se divide por cero.
{
  const vacio = rindePorTrabajo([])
  assert.deepStrictEqual(vacio.filas, [])
  assert.strictEqual(vacio.mediana, null)
  assert.strictEqual(vacio.sinMedir, 0)
}

console.log('OK — rinde: soles por hora de mano, impuestos fuera, orden y mediana')
