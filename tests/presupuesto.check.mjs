/**
 * El presupuesto tiene que caber en una hoja.
 *
 * Nació porque el primero que se mandó a un cliente salió en tres páginas:
 * en pantalla se veía bien y nadie mira el diálogo de impresión hasta que
 * ya está hecho. Esto lo imprime de verdad, con Chromium, y cuenta las
 * páginas del PDF que sale.
 *
 * Necesita el sitio levantado y un presupuesto con token:
 *
 *   node tests/presupuesto.check.mjs <token> [url-base]
 */
import { chromium } from 'playwright'
import assert from 'assert'

const token = process.argv[2]
const base = process.argv[3] || 'http://localhost:3000'
if (!token) {
  console.error('uso: node tests/presupuesto.check.mjs <token> [url-base]')
  process.exit(2)
}

const navegador = await chromium.launch()
try {
  const pagina = await navegador.newPage()
  const r = await pagina.goto(`${base}/presupuesto/${token}`, { waitUntil: 'networkidle' })
  assert.strictEqual(r?.status(), 200, `el presupuesto respondió ${r?.status()}`)

  const pdf = await pagina.pdf({ format: 'A4', printBackground: true })
  // Cada hoja es un objeto "/Type /Page" (sin la "s" de /Pages).
  const hojas = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length
  assert.strictEqual(hojas, 1, `el PDF salió en ${hojas} hojas, tiene que ser 1`)

  // Lo que no es el documento no se imprime.
  await pagina.emulateMedia({ media: 'print' })
  for (const sel of ['.flota', '.barra', '.pie', '.no-imprimir']) {
    const visible = await pagina.locator(sel).first().isVisible().catch(() => false)
    assert.ok(!visible, `${sel} se está imprimiendo`)
  }
  console.log('bien: 1 hoja y sin adornos del sitio')
} finally {
  await navegador.close()
}
