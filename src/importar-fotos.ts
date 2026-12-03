/**
 * Engancha a cada pieza del catalogo las fotos recuperadas de la web vieja.
 *
 * Las piezas ya existian en la base pero compartian cuatro fotos entre todas,
 * porque la mediateca solo tenia cinco archivos. Este script sube las fotos
 * de verdad y le pone a cada pieza su portada y su galeria.
 *
 * El manifiesto lo arma tools/manifiesto.py a partir de fotos-origen/.
 *
 *   npx payload run src/importar-fotos.ts
 *
 * Se puede correr las veces que haga falta: si un archivo ya esta subido lo
 * reutiliza en vez de duplicarlo, y SOLO toca las piezas que todavia no
 * tienen portada.
 *
 * Esa ultima parte no estaba, y costo caro: al correrlo de nuevo para
 * enganchar las fotos de cuatro piezas nuevas, reescribio portada y galeria
 * de las veintitres anteriores y borro las portadas que se habian elegido a
 * mano en el panel. Un script de arranque no debe pisar trabajo posterior.
 *
 * Para rehacer una pieza a proposito, borrale la portada en el panel y vuelve
 * a correr esto; o pasa --rehacer para forzarlas todas, sabiendo lo que hace.
 */
import fs from 'fs'
import path from 'path'
import { getPayload } from 'payload'
import config from '@payload-config'

type Foto = { archivo: string; nombre: string; alt: string }
type Entrada = { slug: string; titulo: string; portada: Foto | null; galeria: Foto[] }

const REHACER = process.argv.includes('--rehacer')
const MANIFIESTO =
  process.argv.find((a, i) => i >= 2 && !a.startsWith('--')) ??
  path.resolve('fotos-origen/manifiesto.json')

const payload = await getPayload({ config })

if (!fs.existsSync(MANIFIESTO)) {
  console.error(`No encuentro el manifiesto: ${MANIFIESTO}`)
  process.exit(1)
}

const entradas: Entrada[] = JSON.parse(fs.readFileSync(MANIFIESTO, 'utf-8'))

/** Sube la foto, o devuelve la que ya estaba con ese nombre.
 *  Payload reconvierte a .webp al subir, asi que el nombre guardado no es el
 *  del archivo de origen: se compara sin extension. */
async function media(f: Foto): Promise<number | null> {
  const previa = await payload.find({
    collection: 'media',
    where: { filename: { like: f.nombre.replace(/\.[^.]+$/, '') } },
    limit: 1,
    depth: 0,
  })
  if (previa.docs.length > 0) return previa.docs[0].id

  if (!fs.existsSync(f.archivo)) {
    console.warn(`    falta el archivo: ${f.archivo}`)
    return null
  }
  const doc = await payload.create({
    collection: 'media',
    data: { alt: f.alt },
    filePath: f.archivo,
  })
  return doc.id
}

let piezasOk = 0
let subidas = 0
let saltadas = 0
let intactas = 0

for (const e of entradas) {
  const encontrada = await payload.find({
    collection: 'piezas',
    where: { slug: { equals: e.slug } },
    limit: 1,
    depth: 0,
  })
  if (encontrada.docs.length === 0) {
    console.warn(`- ${e.slug}: no existe esa pieza, la salto`)
    saltadas++
    continue
  }
  const pieza = encontrada.docs[0]

  // La guarda: una pieza que ya tiene portada se queda como esta. Lo que se
  // haya cambiado despues en el panel manda sobre el manifiesto.
  if (pieza.portada && !REHACER) {
    intactas++
    continue
  }

  if (!e.portada) {
    console.warn(`- ${e.slug}: sin portada en el manifiesto, la salto`)
    saltadas++
    continue
  }

  const antes = await payload.count({ collection: 'media' })
  const portada = await media(e.portada)
  if (!portada) {
    saltadas++
    continue
  }

  const galeria: { imagen: number }[] = []
  for (const g of e.galeria) {
    const id = await media(g)
    if (id) galeria.push({ imagen: id })
  }
  const despues = await payload.count({ collection: 'media' })
  subidas += despues.totalDocs - antes.totalDocs

  await payload.update({
    collection: 'piezas',
    id: pieza.id,
    data: { portada, galeria },
    draft: false,
  })
  piezasOk++
  console.log(`+ ${e.slug.padEnd(26)} portada + ${galeria.length} de galeria`)
}

const total = await payload.count({ collection: 'media' })
console.log('')
console.log(`piezas actualizadas : ${piezasOk}`)
console.log(`piezas sin tocar    : ${intactas}  (ya tenian portada)`)
console.log(`piezas saltadas     : ${saltadas}`)
console.log(`imagenes subidas    : ${subidas}`)
console.log(`media en total      : ${total.totalDocs}`)
process.exit(0)
