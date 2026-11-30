/**
 * Humo de la maqueta: la corre en un DOM real y falla si algo revienta al
 * arrancar o si un bloque se queda vacío. Nació porque un `var` declarado
 * después del arranque dejó media página en blanco sin avisar.
 *
 *   node tests/pagina.check.mjs <ruta-al-html>
 */
import { JSDOM, VirtualConsole } from 'jsdom'
import { readFileSync } from 'fs'
import assert from 'assert'

const ruta = process.argv[2]
if (!ruta) { console.error('uso: node tests/pagina.check.mjs <archivo.html>'); process.exit(2) }

const errores = []
const vc = new VirtualConsole()
vc.on('jsdomError', (e) => errores.push(e.detail?.stack || e.message))
vc.on('error', (...a) => errores.push(a.join(' ')))

const dom = new JSDOM('<!doctype html><html><head></head><body>' + readFileSync(ruta, 'utf8') + '</body></html>', {
  runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc, url: 'https://example.test/',
  beforeParse(w) {
    w.matchMedia = (q) => ({ matches: false, media: q, addEventListener(){}, removeEventListener(){}, addListener(){}, removeListener(){} })
    w.fetch = () => Promise.reject(new Error('sin red'))
    w.Element.prototype.scrollIntoView = () => {}
  },
})
const d = dom.window.document
await new Promise((r) => setTimeout(r, 500))

assert.deepStrictEqual(errores, [], 'la página lanzó errores: ' + errores.join(' | '))

const hay = (sel, min) => assert.ok(d.querySelectorAll(sel).length >= min,
  sel + ' tiene ' + d.querySelectorAll(sel).length + ', esperaba al menos ' + min)

hay('#servicios-grid .servicio', 4)
hay('#pasos .paso', 5)
hay('#datos .dato', 4)
hay('#redes .red', 5)
hay('#filtros .chip', 6)
hay('#rejilla .pieza', 8)
hay('#op-escala .op', 4)
hay('#op-base .op', 4)
hay('#op-acabado .op', 3)
hay('#op-envio .op', 3)
hay('#cot-lineas .boleta__l', 2)

const total = d.getElementById('cot-total').textContent
assert.match(total, /^S\/ [\d.,]+ – S\/ [\d.,]+$/, 'el total no es un rango: ' + total)
assert.ok(d.getElementById('wa-cotiza').href.startsWith('https://wa.me/51933005573?text='), 'link de WhatsApp roto')
assert.ok(d.getElementById('silueta').innerHTML.includes('svg'), 'la silueta no cayó al respaldo sin red')

// Una pieza abre su modal con galería y descripción.
d.querySelector('#rejilla .pieza').click()
await new Promise((r) => setTimeout(r, 200))
assert.ok(!d.getElementById('velo').hidden, 'el modal no abrió')
hay('#m-tiras .tira', 2)
hay('#m-incluye li', 3)
assert.ok(d.getElementById('m-desc').textContent.length > 40, 'la descripción vino vacía')

console.log('OK — la página arranca y todos los bloques se llenan')
