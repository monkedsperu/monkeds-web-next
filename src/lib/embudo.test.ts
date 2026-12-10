/**
 * Comprobaciones del embudo.
 *
 *   npx tsx src/lib/embudo.test.ts
 */
import assert from 'assert'
import {
  A_MANO,
  SIN_ORIGEN,
  canalDe,
  embudoPorCanal,
  motivosContados,
  type CotizacionMin,
} from './embudo'

// ── El canal ─────────────────────────────────────────────────────────────
// Las tres formas de escribir Instagram que de verdad llegan.
assert.strictEqual(canalDe('instagram.com'), 'Instagram')
assert.strictEqual(canalDe('l.instagram.com'), 'Instagram')
assert.strictEqual(canalDe('instagram / cpc / navidad'), 'Instagram')
// Mayusculas y espacios de sobra no hacen un canal nuevo.
assert.strictEqual(canalDe('  TikTok.com '), 'TikTok')
// www no parte el mismo dominio en dos filas.
assert.strictEqual(canalDe('www.pinterest.com'), canalDe('pinterest.com'))
// Sin origen no es "otro": es su propia fila, y es la mas gorda.
assert.strictEqual(canalDe(undefined), SIN_ORIGEN)
assert.strictEqual(canalDe(''), SIN_ORIGEN)
assert.strictEqual(canalDe('   '), SIN_ORIGEN)
// Un enlace pinchado dentro de Gmail es correo, no una busqueda de Google.
assert.strictEqual(canalDe('mail.google.com'), 'Correo')
assert.strictEqual(canalDe('google.com'), 'Google')
// Lo que no esta en la lista sale tal cual, para que se vea que existe.
assert.strictEqual(canalDe('mercadolibre.com.pe'), 'mercadolibre.com.pe')

// ── El embudo ────────────────────────────────────────────────────────────
const solicitudes = [
  { id: 1, origen: 'instagram.com' },
  { id: 2, origen: 'l.instagram.com' },
  { id: 3, origen: 'instagram / cpc / navidad' },
  { id: 4, origen: null }, // directo
  { id: 5, origen: 'tiktok.com' },
]
const cotizaciones: CotizacionMin[] = [
  // Instagram: tres consultas, dos cotizadas, una cerrada de S/ 500.
  { solicitud: 1, estado: 'aceptada', total: 500 },
  { solicitud: 2, estado: 'rechazada', total: 900, motivo: 'precio' },
  // Directo: una consulta, una cotizada, cerrada y mas gorda.
  { solicitud: 4, estado: 'aceptada', total: 1200 },
  // A mano: sin solicitud detras.
  { solicitud: null, estado: 'aceptada', total: 300 },
  // Una solicitud que ya no existe cuenta igual que las de a mano.
  { solicitud: 999, estado: 'enviada', total: 400 },
  // Con profundidad > 0 la relacion llega como objeto, no como numero.
  { solicitud: { id: 5 }, estado: 'rechazada', total: 700, motivo: 'plazo' },
]
const e = embudoPorCanal(solicitudes, cotizaciones)
const de = (canal: string) => e.find((f) => f.canal === canal)!

// Las tres maneras de escribir Instagram cayeron en una sola fila.
assert.strictEqual(de('Instagram').consultas, 3)
assert.strictEqual(de('Instagram').cotizadas, 2)
assert.strictEqual(de('Instagram').cerradas, 1)
assert.strictEqual(de('Instagram').vendido, 500)
assert.strictEqual(de('Instagram').cierre, 50)

assert.strictEqual(de(SIN_ORIGEN).consultas, 1)
assert.strictEqual(de(SIN_ORIGEN).vendido, 1200)
assert.strictEqual(de(SIN_ORIGEN).cierre, 100)

// La relacion como objeto se entiende igual que el id suelto.
assert.strictEqual(de('TikTok').cotizadas, 1)
assert.strictEqual(de('TikTok').vendido, 0)
assert.strictEqual(de('TikTok').cierre, 0)

// Sin solicitud y con solicitud borrada van las dos al mismo cajon.
assert.strictEqual(de(A_MANO).cotizadas, 2)
assert.strictEqual(de(A_MANO).vendido, 300)
// Nadie consulto por la web en ese cajon, por definicion.
assert.strictEqual(de(A_MANO).consultas, 0)

// Manda el dinero: directo (1200) por delante de Instagram (500).
assert.strictEqual(e[0].canal, SIN_ORIGEN)
assert.strictEqual(e[1].canal, 'Instagram')

// Nada se pierde ni se cuenta dos veces.
assert.strictEqual(
  e.reduce((a, f) => a + f.consultas, 0),
  solicitudes.length,
)
assert.strictEqual(
  e.reduce((a, f) => a + f.cotizadas, 0),
  cotizaciones.length,
)

// Un canal sin cotizar ninguna no cierra el 0%: no se sabe todavia.
const soloConsultas = embudoPorCanal([{ id: 7, origen: 'tiktok.com' }], [])
assert.strictEqual(soloConsultas[0].cierre, null)

// Sin nada que mirar, una tabla vacia y no una fila de ceros.
assert.deepStrictEqual(embudoPorCanal([], []), [])

// ── Por que se caen ──────────────────────────────────────────────────────
const m = motivosContados([
  { estado: 'rechazada', total: 900, motivo: 'precio' },
  { estado: 'rechazada', total: 500, motivo: 'precio' },
  { estado: 'rechazada', total: 700, motivo: 'plazo' },
  { estado: 'rechazada', total: 100 }, // sin explicar
  { estado: 'rechazada', total: 100, motivo: 'inventado' }, // clave que ya no existe
  { estado: 'aceptada', total: 999, motivo: 'precio' }, // no es una perdida
  { estado: 'enviada', total: 999 },
])
assert.strictEqual(m.filas.length, 2)
// El motivo que mas se repite va primero.
assert.strictEqual(m.filas[0].motivo, 'Le pareció caro')
assert.strictEqual(m.filas[0].cuantas, 2)
assert.strictEqual(m.filas[0].perdido, 1400)
assert.strictEqual(m.filas[1].motivo, 'Lo quería antes')
// Una clave que no reconozco cuenta como sin explicar, no se tira.
assert.strictEqual(m.sinMotivo, 2)
// Una aceptada no entra en las perdidas aunque arrastre un motivo viejo.
assert.strictEqual(
  m.filas.reduce((a, f) => a + f.cuantas, 0) + m.sinMotivo,
  5,
)

console.log('OK — embudo: canales, cruce con cotizaciones, dinero y motivos de perdida')
