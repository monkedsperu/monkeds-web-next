/**
 * npx tsx src/lib/codigo.test.ts
 */
import assert from 'assert'
import { claveDeBusqueda, conGuion, LARGO_CODIGO, normalizarCodigo, nuevoCodigo } from './codigo'

// --- Forma del codigo ---
const c = nuevoCodigo()
assert.equal(c.length, LARGO_CODIGO)
assert.match(c, /^[0-9A-HJKMNP-TV-Z]{8}$/, 'solo el alfabeto Crockford')
assert.ok(!/[ILOU]/.test(c), 'sin las letras que se confunden')

// --- Sin sesgo: las 32 letras tienen que salir todas en una muestra grande ---
const vistas = new Set<string>()
for (let i = 0; i < 4000; i++) for (const l of nuevoCodigo()) vistas.add(l)
assert.equal(vistas.size, 32, `salieron ${vistas.size} letras distintas de 32`)

// --- Sin repetidos ---
const muchos = new Set(Array.from({ length: 5000 }, () => nuevoCodigo()))
assert.equal(muchos.size, 5000, 'dos codigos iguales en 5000')

// --- Lo que teclea el cliente ---
assert.equal(normalizarCodigo('7f3k-2qxr'), '7F3K2QXR')
assert.equal(normalizarCodigo('MK-7F3K 2QXR'), '7F3K2QXR', 'el MK- y los espacios sobran')
assert.equal(normalizarCodigo('mk7f3k2qxr'), '7F3K2QXR', 'tambien sin guion')
assert.equal(normalizarCodigo('OI1L'), '0111', 'O->0, I y L->1')

// Un codigo que de verdad empieza por MK no se recorta.
assert.equal(normalizarCodigo('MK3K2QXR'), 'MK3K2QXR')
assert.equal(claveDeBusqueda('MK3K2QXR'), 'MK3K2QXR')

// El numero de pedido NO sirve como llave: es consecutivo y se adivina.
assert.equal(claveDeBusqueda('MK-0004'), null)
assert.equal(claveDeBusqueda('MK-0004'), null)

// --- claveDeBusqueda ---
assert.equal(claveDeBusqueda(' 7f3k-2qxr '), '7F3K2QXR')
assert.equal(claveDeBusqueda('corto'), null, 'menos de 8 no se busca')
assert.equal(claveDeBusqueda(''), null)
assert.equal(claveDeBusqueda('demasiado largo para ser codigo'), null)

// Los tokens de antes pasan tal cual, en minuscula.
const hex32 = '4bd586cf27124952afcded9c550a4b35'
assert.equal(claveDeBusqueda(hex32), hex32)
assert.equal(claveDeBusqueda(hex32.toUpperCase()), hex32)
const uuid = '3f2b1c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d'
assert.equal(claveDeBusqueda(uuid), uuid)

// Un hexadecimal de 32 no se confunde con un codigo nuevo.
assert.notEqual(claveDeBusqueda(hex32), normalizarCodigo(hex32))

// --- Presentacion ---
assert.equal(conGuion('7F3K2QXR'), '7F3K-2QXR')
assert.equal(conGuion(hex32), hex32, 'lo que no mide 8 se deja quieto')

console.log('OK — codigos cortos: forma, reparto, normalizacion y compatibilidad')
