/**
 * Comprobaciones de la lista de clientes.
 *
 *   npx tsx src/lib/clientes.test.ts
 */
import assert from 'assert'
import { agruparClientes, claveNumero, type PedidoCliente } from './clientes'

const HOY = new Date('2026-12-10T12:00:00Z')
const hace = (dias: number) =>
  new Date(HOY.getTime() - dias * 86400000).toISOString()

const base: PedidoCliente = {
  whatsapp: '933005573',
  nombre: 'Ana',
  estado: 'entregado',
  pagado: 500,
  creado: hace(10),
}

// ── El mismo cliente, escrito de tres formas ──────────────────────────────
// Es el caso real: uno vino del formulario, otro lo escribiste a mano y el
// tercero de un copiar y pegar. Sin normalizar serian tres clientes y la
// lista de recompra saldria siempre vacia.
{
  const { filas, cuantos, repiten } = agruparClientes(
    [
      { ...base, whatsapp: '+51 933 005 573', pagado: 300 },
      { ...base, whatsapp: '933005573', pagado: 400 },
      { ...base, whatsapp: '51933005573', pagado: 500 },
    ],
    HOY,
  )
  assert.strictEqual(cuantos, 1)
  assert.strictEqual(filas[0]!.pedidos, 3)
  assert.strictEqual(filas[0]!.gastado, 1200)
  assert.strictEqual(repiten, 1)
}

assert.strictEqual(claveNumero('+51 933 005 573'), '933005573')
assert.strictEqual(claveNumero('933-005-573'), '933005573')
// Dos numeros distintos no se juntan por acabar parecido.
assert.notStrictEqual(claveNumero('933005573'), claveNumero('933005574'))
// Lo que no puede ser un telefono no agrupa a nadie.
assert.strictEqual(claveNumero(''), null)
assert.strictEqual(claveNumero(null), null)
assert.strictEqual(claveNumero(undefined), null)
assert.strictEqual(claveNumero('abc'), null)
assert.strictEqual(claveNumero('12345'), null)

// ── Los pedidos sin numero se cuentan, no se reparten ─────────────────────
{
  const { filas, sinNumero } = agruparClientes(
    [base, { ...base, whatsapp: null }, { ...base, whatsapp: '  ' }],
    HOY,
  )
  assert.strictEqual(filas.length, 1)
  assert.strictEqual(sinNumero, 2)
}

// ── Un anulado no es un cliente ───────────────────────────────────────────
// No pago y no se le hizo nada: contarlo inflaria la lista con gente que
// nunca compro.
{
  const { filas, cuantos } = agruparClientes(
    [base, { ...base, whatsapp: '987654321', estado: 'cancelado', pagado: 0 }],
    HOY,
  )
  assert.strictEqual(cuantos, 1)
  assert.strictEqual(filas[0]!.nombre, 'Ana')
}

// Lo que esta en marcha si cuenta: ya pago el adelanto.
{
  const { cuantos } = agruparClientes([{ ...base, estado: 'pintado', pagado: 250 }], HOY)
  assert.strictEqual(cuantos, 1)
}

// ── Cuanto hace que no vuelve ─────────────────────────────────────────────
// El ultimo encargo manda, no el primero: quien compro hace un anyo y
// volvio ayer no es un cliente perdido.
{
  const { filas } = agruparClientes(
    [
      { ...base, pagado: 100, creado: hace(400) },
      { ...base, pagado: 100, creado: hace(1) },
    ],
    HOY,
  )
  assert.strictEqual(filas[0]!.diasSinVolver, 1)
  assert.strictEqual(filas[0]!.pedidos, 2)
}

// Sin fecha no se inventa una.
{
  const { filas } = agruparClientes([{ ...base, creado: null }], HOY)
  assert.strictEqual(filas[0]!.diasSinVolver, null)
}

// ── El nombre del pedido mas reciente es el que vale ──────────────────────
// Si una vez se escribio mal y luego se corrigio, la correccion gana.
{
  const { filas } = agruparClientes(
    [
      { ...base, nombre: 'ana', creado: hace(90) },
      { ...base, nombre: 'Ana Quispe', creado: hace(2) },
    ],
    HOY,
  )
  assert.strictEqual(filas[0]!.nombre, 'Ana Quispe')
}

// Sin nombre en ningun pedido, algo que se pueda leer en la tabla.
assert.strictEqual(agruparClientes([{ ...base, nombre: null }], HOY).filas[0]!.nombre, 'Sin nombre')

// ── El orden: por lo que te dejo ──────────────────────────────────────────
// El que mas gasto vale mas recuperar, aunque se haya ido hace menos.
{
  const { filas, cuantos, repiten } = agruparClientes(
    [
      { ...base, whatsapp: '911111111', nombre: 'Poco', pagado: 200, creado: hace(300) },
      { ...base, whatsapp: '922222222', nombre: 'Mucho', pagado: 3000, creado: hace(5) },
      { ...base, whatsapp: '933333333', nombre: 'Medio', pagado: 900, creado: hace(5) },
      { ...base, whatsapp: '933333333', nombre: 'Medio', pagado: 900, creado: hace(60) },
    ],
    HOY,
  )
  assert.deepStrictEqual(
    filas.map((f) => f.nombre),
    ['Mucho', 'Medio', 'Poco'],
  )
  assert.strictEqual(cuantos, 3)
  // Solo Medio volvio.
  assert.strictEqual(repiten, 1)
}

// ── Nada se pierde ni se cuenta dos veces ─────────────────────────────────
{
  const pedidos: PedidoCliente[] = [
    { ...base, whatsapp: '911111111', pagado: 100 },
    { ...base, whatsapp: '911111111', pagado: 250.5 },
    { ...base, whatsapp: '922222222', pagado: 49.5 },
    { ...base, whatsapp: null, pagado: 999 },
    { ...base, whatsapp: '933333333', estado: 'cancelado', pagado: 999 },
  ]
  const { filas, sinNumero } = agruparClientes(pedidos, HOY)
  assert.strictEqual(
    filas.reduce((a, f) => a + f.pedidos, 0),
    3,
  )
  assert.strictEqual(
    filas.reduce((a, f) => a + f.gastado, 0),
    400,
  )
  assert.strictEqual(sinNumero, 1)
}

// Sin pedidos, nada que dividir ni ordenar.
{
  const vacio = agruparClientes([], HOY)
  assert.deepStrictEqual(vacio.filas, [])
  assert.strictEqual(vacio.cuantos, 0)
  assert.strictEqual(vacio.repiten, 0)
}

console.log('OK — clientes: un numero por persona, recompra, lo que dejo y cuanto hace')
