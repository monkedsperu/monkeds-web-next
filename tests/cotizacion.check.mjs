/**
 * El cotizador maneja dinero, así que su cálculo se prueba contra números
 * hechos a mano. Se corre con:  node tests/cotizacion.check.mjs
 *
 * Importa el módulo real transpilándolo con tsx, para que la prueba no se
 * quede probando una copia que luego se desincroniza.
 */
import assert from 'assert'
import { register } from 'tsx/esm/api'

register()
const { calcular } = await import('../src/lib/cotizacion.ts')

/** Los mismos valores por defecto que trae el global de Precios. */
const PRECIOS = {
  escalas: [
    { escala: '1/10', alturaAprox: 18, precioBase: 250 },
    { escala: '1/8', alturaAprox: 22, precioBase: 350 },
    { escala: '1/6', alturaAprox: 30, precioBase: 600 },
    { escala: '1/4', alturaAprox: 45, precioBase: 1200 },
  ],
  bases: [
    { clave: 'peana', nombre: 'Peana simple', recargo: 0 },
    { clave: 'tematica', nombre: 'Peana temática', recargo: 18 },
    { clave: 'escenario', nombre: 'Escenario', recargo: 45 },
    { clave: 'diorama', nombre: 'Diorama', recargo: 90 },
  ],
  acabados: [
    { clave: 'basico', nombre: 'Básico', factor: 1 },
    { clave: 'medio', nombre: 'Medio', factor: 1.35 },
    { clave: 'premium', nombre: 'Premium', factor: 1.8 },
  ],
  extras: [
    { clave: 'led', nombre: 'Luces LED', precio: 200 },
    { clave: 'placa', nombre: 'Placa grabada', precio: 45 },
  ],
  envios: [
    { clave: 'lima', nombre: 'Lima', precio: 20 },
    { clave: 'provincia', nombre: 'Provincia', precio: 40 },
    { clave: 'recojo', nombre: 'Recojo o feria', precio: 0 },
  ],
  factorPersonajeExtra: 0.8,
  piezaIntercambiable: 60,
  margenEstimado: 8,
  umbralAdelanto30: 1000,
}

const base = {
  personajes: 1,
  escala: 2,
  base: 'peana',
  acabado: 'basico',
  extras: [],
  piezasExtra: 0,
  envio: 'recojo',
}
const con = (p) => calcular(PRECIOS, { ...base, ...p })
const casi = (a, b, msg) => assert.ok(Math.abs(a - b) < 0.01, `${msg}: ${a} ≠ ${b}`)

// 1. Lo mínimo: una figura 1/6 básica, sin base ni extras ni envío.
casi(con({}).total, 600, 'figura sola 1/6 básica')

// 2. Personajes extra al 80%: 600 × (1 + 2×0.8) = 1560.
casi(con({ personajes: 3 }).figuras, 1560, 'tres personajes')

// 3. El recargo de la base se aplica antes del acabado.
//    (600 + 600×0.45) × 1.35 = 870 × 1.35 = 1174.5
casi(con({ base: 'escenario', acabado: 'medio' }).total, 1174.5, 'escenario con acabado medio')

// 4. Piezas intercambiables y extras NO se multiplican por el acabado.
//    600×1.8 = 1080, + 2×60 + 200 = 1400
casi(con({ acabado: 'premium', piezasExtra: 2, extras: ['led'] }).total, 1400, 'extras fuera del multiplicador')

// 5. El envío suma, pero queda fuera del rango: el margen solo toca el trabajo.
{
  const r = con({ envio: 'provincia' })
  casi(r.total, 640, 'con envío a provincia')
  casi(r.desde, 600 * 0.92 + 40, 'extremo bajo del rango')
  casi(r.hasta, 600 * 1.08 + 40, 'extremo alto del rango')
  casi(r.hasta - r.desde, 600 * 0.16, 'el envío no ensancha el rango')
}

// 6. El adelanto baja a 30% al pasar el umbral.
assert.strictEqual(con({}).pctAdelanto, 50, 'bajo el umbral: 50%')
assert.strictEqual(con({ escala: 3 }).pctAdelanto, 30, 'sobre el umbral: 30%')
casi(con({ escala: 3 }).adelanto, 1200 * 0.3, 'monto del adelanto')

// 7. Los plazos crecen con el trabajo, no al azar.
assert.strictEqual(con({}).semanas, 3, 'plazo mínimo')
assert.strictEqual(con({ personajes: 3, acabado: 'premium', base: 'diorama' }).semanas, 9, 'plazo del encargo grande')

// 8. El caso que revisamos a mano con el cliente.
{
  const r = con({ personajes: 3, escala: 3, acabado: 'medio', piezasExtra: 1, extras: ['led'], envio: 'provincia' })
  casi(r.figuras, 3120, 'tres personajes en 1/4')
  casi(r.trabajo, 3120 * 1.35 + 60 + 200, 'trabajo del encargo grande')
  casi(r.total, 3120 * 1.35 + 60 + 200 + 40, 'total del encargo grande')
  assert.strictEqual(Math.round(r.desde), 4154, 'rango bajo')
  assert.strictEqual(Math.round(r.hasta), 4870, 'rango alto')
}

// 9. Sin datos no revienta: devuelve ceros en vez de NaN.
{
  const vacio = calcular({}, base)
  assert.ok(Number.isFinite(vacio.total), 'sin precios configurados no debe dar NaN')
}

// ── Que parte del trabajo se encarga ───────────────────────────────────
{
  const entera = calcular(PRECIOS, base)
  const impresion = calcular(PRECIOS, { ...base, servicio: 'impresion' })
  const pintado = calcular(PRECIOS, { ...base, servicio: 'pintado' })

  // Cada uno paga su parte, y nadie paga la entera.
  assert.ok(impresion.total < entera.total, 'solo impresion cuesta menos')
  assert.ok(pintado.total < entera.total, 'solo pintado cuesta menos')

  // Imprimir es el 45% del precio de la pieza, sin multiplicar por el
  // acabado: no se pinta, asi que el nivel de acabado no significa nada.
  const pieza = entera.figuras + entera.escenario
  assert.ok(
    Math.abs(impresion.trabajo - impresion.costoEnvio - pieza * 0.45) < 0.01,
    `impresion ${impresion.trabajo - impresion.costoEnvio} vs ${pieza * 0.45}`,
  )

  // Y el acabado si cuenta cuando hay alguien pintando.
  const premium = calcular(PRECIOS, { ...base, servicio: 'pintado', acabado: 'premium' })
  assert.ok(premium.total > pintado.total, 'el acabado sube el pintado')
  const premiumSinPintar = calcular(PRECIOS, { ...base, servicio: 'impresion', acabado: 'premium' })
  assert.strictEqual(premiumSinPintar.total, impresion.total, 'y no toca la impresion sola')

  // Medio trabajo, menos semanas.
  assert.ok(impresion.semanas < entera.semanas, 'se entrega antes')

  /*
   * Los extras son trabajo de acabado y no se cobran en solo impresion,
   * aunque sigan elegidos: alguien puede marcarlos y cambiar de servicio
   * despues, y el precio no puede seguir cobrandolos.
   */
  const conExtras = { ...base, extras: Object.keys(PRECIOS.extras ?? {}).length ? [PRECIOS.extras[0].clave] : [] }
  const enteraExtras = calcular(PRECIOS, conExtras)
  const impresionExtras = calcular(PRECIOS, { ...conExtras, servicio: 'impresion' })
  assert.ok(enteraExtras.extras > 0, 'el caso de prueba tiene un extra')
  assert.strictEqual(impresionExtras.extras, 0, 'en impresion los extras no se cobran')
  assert.strictEqual(impresionExtras.total, impresion.total, 'ni se cuelan en el total')

  // Sin decir nada, la pieza entera: los pedidos de antes siguen igual.
  const { servicio: _, ...sinServicio } = base
  assert.strictEqual(calcular(PRECIOS, sinServicio).total, entera.total)
}

console.log('OK — el cotizador calcula lo que debe (9 casos)')
