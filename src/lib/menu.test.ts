/**
 * Comprobaciones del menú configurable y del reescrito de las fotos.
 *
 *   npx tsx src/lib/menu.test.ts
 */
import assert from 'assert'
import type { Configuracion } from '@/payload-types'
import { ENLACES, enlaceOculto, menuVisible } from './menu'
import { conMarca } from './formato'

const cfg = (extra: Partial<Configuracion> = {}) => ({ ...extra }) as Configuracion

// Sin nada configurado sale el menú entero: una columna recién añadida a la
// base viene a null, y null no puede esconder una sección.
assert.strictEqual(menuVisible(cfg()).length, ENLACES.length)
assert.strictEqual(menuVisible(cfg({ menuCotizar: null })).length, ENLACES.length)

// Apagar una la quita, y solo a ella.
const sinCotizar = menuVisible(cfg({ menuCotizar: false }))
assert.strictEqual(sinCotizar.length, ENLACES.length - 1)
assert.ok(!sinCotizar.some((e) => e.href === '/cotizar'))
assert.ok(sinCotizar.some((e) => e.href === '/catalogo'))

// El pie tiene enlaces más finos: los anclas y los filtros caen con su sección.
const apagado = cfg({ menuServicios: false, menuCatalogo: false })
assert.ok(enlaceOculto(apagado, '/servicios'))
assert.ok(enlaceOculto(apagado, '/servicios#pintado'))
assert.ok(enlaceOculto(apagado, '/catalogo?filtro=oferta'))
assert.ok(!enlaceOculto(apagado, '/nosotros'))
// Y no se lleva por delante una ruta que solo empieza igual.
assert.ok(!enlaceOculto(apagado, '/catalogos-antiguos'))

// La URL de Payload pasa por la ruta de la marca de agua.
assert.strictEqual(conMarca('/api/media/file/arthas-800x1067.avif'), '/foto/arthas-800x1067.avif')
// El parámetro de versión que cuelga Payload no viaja: la ruta no lo usa.
assert.strictEqual(conMarca('/api/media/file/x.webp?1764210000'), '/foto/x.webp')
// Lo que no tenga la forma esperada se queda como está, antes que romper la foto.
assert.strictEqual(conMarca('https://cdn.example.com/a/b.jpg'), 'https://cdn.example.com/a/b.jpg')
assert.strictEqual(conMarca(''), '')
assert.strictEqual(conMarca('/api/media/file/'), '/api/media/file/')

console.log('bien: menú y marca de agua')

// El seguimiento es un enlace del menu como los demas, y se puede apagar.
const sinSeguimiento = menuVisible(cfg({ menuSeguimiento: false }))
assert.ok(!sinSeguimiento.some((e) => e.href === '/seguimiento'))
assert.ok(menuVisible(cfg()).some((e) => e.href === '/seguimiento'))
// Y apagarlo se lleva tambien su enlace del pie.
assert.ok(enlaceOculto(cfg({ menuSeguimiento: false }), '/seguimiento'))
