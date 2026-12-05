/**
 * Comprueba que el cálculo da lo mismo que la hoja de Edgar.
 *
 *   npx tsx src/lib/costeo.test.ts
 *
 * Si algún día cambias una fórmula y esto deja de cuadrar, el fallo lo ves
 * aquí y no en un presupuesto que ya le mandaste a un cliente.
 */

import assert from 'node:assert/strict'
import { costear, type Proyecto, type Tarifas } from './costeo'

const r2 = (n: number) => Math.round(n * 100) / 100

const TARIFAS: Tarifas = {
  tipoCambio: 3.5,

  resinaPrecioKgUsd: 20,
  resinaDepreciacionHora: 1,
  resinaElectricidadHora: 0.3,

  filamentoPrecioKgUsd: 20,
  filamentoDepreciacionHora: 1,
  filamentoElectricidadHora: 0.3,

  pagoPorHora: 10,
  pctTecnico: 70,

  pctFallas: 10,
  pctGanancia: 60,

  insumosTaller: 3,
  porTamano: {
    chica: { pinturas: 5, packaging: 3 },
    mediana: { pinturas: 10, packaging: 6 },
    grande: { pinturas: 18, packaging: 10 },
  },

  pctIgv: 18,
  pctRenta: 1.5,
}

// El caso de la hoja: 180 g de resina, 5 h de máquina, 10 h de trabajo, chica.
const HOJA: Proyecto = {
  gramosResina: 180,
  horasResina: 5,
  gramosFilamento: 0,
  horasFilamento: 0,
  horasTrabajo: 10,
  tamano: 'chica',
  cantidad: 1,
}

const c = costear(HOJA, TARIFAS)

assert.equal(c.lineas.find((l) => l.concepto === 'Resina')?.monto, 12.6)
assert.equal(c.subtotal, 131.36, `subtotal ${c.subtotal}, la hoja dice 131.36`)
assert.equal(c.utilidad, 78.82, `utilidad ${c.utilidad}, la hoja dice 78.82`)
assert.equal(c.valorNeto, 210.18, `valor neto ${c.valorNeto}, la hoja dice 210.18`)
assert.equal(c.igv, 37.83, `igv ${c.igv}, la hoja dice 37.83`)
assert.equal(c.renta, 3.15, `renta ${c.renta}, la hoja dice 3.15`)
assert.equal(c.precioFinal, 251.16, `precio final ${c.precioFinal}, la hoja dice 251.16`)
assert.deepEqual(c.mezcla, { resina: 100, filamento: 0 })

// Mezcla: la mitad de los gramos en cada material.
const mixto = costear({ ...HOJA, gramosResina: 90, gramosFilamento: 90, horasFilamento: 3 }, TARIFAS)
assert.deepEqual(mixto.mezcla, { resina: 50, filamento: 50 })
assert.ok(mixto.precioFinal > c.precioFinal, 'tres horas más de máquina deben costar más')

// Solo filamento.
const fdm = costear({ ...HOJA, gramosResina: 0, horasResina: 0, gramosFilamento: 180, horasFilamento: 5 }, TARIFAS)
assert.deepEqual(fdm.mezcla, { resina: 0, filamento: 100 })
assert.equal(fdm.precioFinal, 251.16, 'con las mismas tarifas tiene que dar igual')

// Cantidad: los insumos fijos no se multiplican, así que dos piezas cuestan
// menos del doble.
const dos = costear({ ...HOJA, cantidad: 2 }, TARIFAS)
assert.ok(dos.precioUnitario < c.precioFinal, 'dos iguales deben salir más baratas por unidad')

console.log('costeo: todo cuadra con la hoja. Precio final', c.precioFinal)

// Extras y envío: suman antes de impuestos, y no pasan por el margen.
const conExtras = costear(HOJA, TARIFAS, [
  { concepto: 'Luces LED', monto: 200 },
  { concepto: 'Envío · Lima', monto: 20 },
])
assert.equal(conExtras.subtotal, 131.36, 'el coste de produccion no cambia')
assert.equal(conExtras.valorNeto, 210.18, 'el margen tampoco')
assert.equal(conExtras.adicionales, 220)
assert.equal(conExtras.baseImponible, 430.18)
assert.equal(conExtras.igv, 77.43, `igv ${conExtras.igv}`)
assert.equal(conExtras.precioFinal, 514.06, `precio final ${conExtras.precioFinal}`)
// Si pasaran por el margen de 60%, los 220 se habrian convertido en 352.
assert.ok(
  conExtras.precioFinal - c.precioFinal < 300,
  'un extra de 200 no puede subir el precio mas de 300',
)

console.log('costeo: extras y envio tambien cuadran. Con LED y Lima:', conExtras.precioFinal)

// ── Precio forzado ──────────────────────────────────────────────────────
// Al poner el precio a mano, lo que cede es la ganancia: los materiales,
// la maquina y tus horas cuestan lo mismo, y los impuestos salen del
// precio nuevo hacia atras.
{
  const natural = costear(HOJA, TARIFAS)
  const forzado = costear(HOJA, TARIFAS, [], 200)

  assert.strictEqual(forzado.precioFinal, 200)
  assert.strictEqual(forzado.precioCalculado, natural.precioCalculado)
  assert.ok(forzado.forzado)

  // Los costes no se mueven: no bajan porque tu cobres menos.
  assert.strictEqual(forzado.subtotal, natural.subtotal)
  assert.strictEqual(forzado.grupos.materiales, natural.grupos.materiales)
  assert.strictEqual(forzado.grupos.trabajo, natural.grupos.trabajo)

  // Base + IGV + renta tiene que dar el precio que escribiste.
  assert.ok(
    Math.abs(forzado.baseImponible + forzado.igv + forzado.renta - 200) < 0.02,
    `base+igv+renta = ${forzado.baseImponible + forzado.igv + forzado.renta}`,
  )

  // Y la ganancia es lo que sobra. Bajando de 251 a 200, baja.
  assert.ok(forzado.utilidad < natural.utilidad, 'forzar hacia abajo baja la ganancia')
}

// Forzar por debajo del coste deja la ganancia en negativo, que es el
// aviso de que estas vendiendo perdiendo dinero.
{
  const c = costear(HOJA, TARIFAS, [], 50)
  assert.ok(c.utilidad < 0, `utilidad ${c.utilidad} deberia ser negativa`)
}

// Sin forzar, nada cambia respecto a lo de siempre.
{
  const c = costear(HOJA, TARIFAS)
  assert.strictEqual(c.forzado, false)
  assert.strictEqual(c.precioFinal, c.precioCalculado)
  assert.strictEqual(c.precioFinal, 251.16)
}

// Los tres montones suman el coste: nada se pierde al agrupar.
{
  const c = costear(HOJA, TARIFAS)
  const suma = c.grupos.materiales + c.grupos.luz + c.grupos.maquina + c.grupos.trabajo
  assert.ok(Math.abs(suma - c.subtotal) < 0.02, `grupos ${suma} vs subtotal ${c.subtotal}`)
}

console.log('costeo: precio forzado y los cuatro montones del coste')

// ── Que parte del trabajo se hace ───────────────────────────────────────
{
  const completo = costear(HOJA, TARIFAS)
  const soloImpresion = costear({ ...HOJA, trabajo: 'impresion' }, TARIFAS)
  const soloPintado = costear({ ...HOJA, trabajo: 'pintado' }, TARIFAS)

  // Sin pintar no se cobran las pinturas: el cliente las pone el.
  assert.ok(
    soloImpresion.subtotal < completo.subtotal,
    `impresion ${soloImpresion.subtotal} deberia costar menos que completo ${completo.subtotal}`,
  )
  assert.ok(!soloImpresion.lineas.some((l) => /pintura/i.test(l.concepto)))
  assert.strictEqual(
    r2(completo.grupos.materiales - soloImpresion.grupos.materiales),
    TARIFAS.porTamano.chica.pinturas,
  )

  // Pintando si se cobran, aunque la resina la haya puesto otro.
  assert.ok(soloPintado.lineas.some((l) => /pintura/i.test(l.concepto)))
  assert.strictEqual(soloPintado.subtotal, completo.subtotal)

  // Sin decir nada, la pieza entera.
  assert.strictEqual(costear({ ...HOJA, trabajo: 'completo' }, TARIFAS).subtotal, completo.subtotal)
}

console.log('costeo: solo impresion no paga pinturas')
