/**
 * Comprobaciones de la demanda por pieza.
 *
 *   npx tsx src/lib/demanda.test.ts
 */
import assert from 'assert'
import { demandaPorPieza, PARA_TIRADA, type InteresMin } from './demanda'

// ── Agrupa por pieza ──────────────────────────────────────────────────────
{
  const { filas, cuantos } = demandaPorPieza([
    { pieza: 1 },
    { pieza: 1 },
    { pieza: 2 },
  ])
  assert.strictEqual(filas.length, 2)
  assert.strictEqual(cuantos, 3)
  assert.strictEqual(filas[0]!.pieza, 1)
  assert.strictEqual(filas[0]!.cuantos, 2)
}

// La relacion llega como numero o como objeto segun el depth de la
// consulta. Las dos formas son la misma pieza.
{
  const { filas } = demandaPorPieza([
    { pieza: 7 },
    { pieza: { id: 7, titulo: 'Jinx', slug: 'jinx' } },
  ])
  assert.strictEqual(filas.length, 1)
  assert.strictEqual(filas[0]!.cuantos, 2)
  // El titulo lo pone el que vino poblado, no el numero suelto, y da igual
  // en que orden lleguen.
  assert.strictEqual(filas[0]!.titulo, 'Jinx')
  assert.strictEqual(filas[0]!.slug, 'jinx')
}
{
  const { filas } = demandaPorPieza([
    { pieza: { id: 7, titulo: 'Jinx', slug: 'jinx' } },
    { pieza: 7 },
  ])
  assert.strictEqual(filas[0]!.titulo, 'Jinx')
}

// Sin nada poblado, algo que se pueda leer en la tabla.
assert.strictEqual(demandaPorPieza([{ pieza: 42 }]).filas[0]!.titulo, 'Pieza 42')

// Un interes cuya pieza se borro no agrupa a nadie y no rompe la cuenta.
{
  const { filas, cuantos } = demandaPorPieza([{ pieza: null }, { pieza: undefined }, { pieza: 1 }])
  assert.strictEqual(filas.length, 1)
  // `cuantos` es la gente que hay en la lista, estén o no atribuidos.
  assert.strictEqual(cuantos, 3)
}

// ── A quien falta escribirle ──────────────────────────────────────────────
{
  const { filas } = demandaPorPieza([
    { pieza: 1, avisado: true },
    { pieza: 1, avisado: false },
    { pieza: 1 },
    { pieza: 1, avisado: null },
  ])
  assert.strictEqual(filas[0]!.cuantos, 4)
  // Sin marcar es sin avisar: el que no se marco es el que falta.
  assert.strictEqual(filas[0]!.sinAvisar, 3)
}

// ── El umbral de la tirada ────────────────────────────────────────────────
{
  const casi: InteresMin[] = Array.from({ length: PARA_TIRADA - 1 }, () => ({ pieza: 1 }))
  const d = demandaPorPieza(casi)
  assert.strictEqual(d.filas[0]!.lista, false)
  assert.strictEqual(d.listas, 0)
}
{
  const justo: InteresMin[] = Array.from({ length: PARA_TIRADA }, () => ({ pieza: 1 }))
  const d = demandaPorPieza(justo)
  assert.strictEqual(d.filas[0]!.lista, true)
  assert.strictEqual(d.listas, 1)
}

// ── El orden: lo que mas gente quiere, arriba ─────────────────────────────
{
  const { filas } = demandaPorPieza([
    { pieza: 1 },
    { pieza: 2 },
    { pieza: 2 },
    { pieza: 2 },
    { pieza: 3 },
    { pieza: 3 },
  ])
  assert.deepStrictEqual(
    filas.map((f) => f.pieza),
    [2, 3, 1],
  )
}

// A igualdad de gente, primero la que tiene mas sin avisar: es la que
// todavia tiene trabajo pendiente.
{
  const { filas } = demandaPorPieza([
    { pieza: 1, avisado: true },
    { pieza: 1, avisado: true },
    { pieza: 2, avisado: false },
    { pieza: 2, avisado: false },
  ])
  assert.strictEqual(filas[0]!.pieza, 2)
}

// Nadie esperando no es un error.
{
  const vacio = demandaPorPieza([])
  assert.deepStrictEqual(vacio.filas, [])
  assert.strictEqual(vacio.cuantos, 0)
  assert.strictEqual(vacio.listas, 0)
}

console.log('OK — demanda: agrupa por pieza, cuenta sin avisar y marca cuando hay tirada')
