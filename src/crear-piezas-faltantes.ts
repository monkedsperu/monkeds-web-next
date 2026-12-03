/**
 * Crea las cuatro piezas que estaban en la tienda vieja y no se habian
 * pasado a la nueva. Los precios y las descripciones salen de los ficha.txt
 * recuperados de monkeds.com; la escala y la altura, de lo que dice cada
 * descripcion o de lo que se ve en las fotos.
 *
 *   npx payload run src/crear-piezas-faltantes.ts
 *
 * Idempotente: si el slug ya existe, la salta. Las fotos las engancha
 * despues `npm run fotos:importar`, que lee el mismo manifiesto.
 */
import { getPayload } from 'payload'
import config from '@payload-config'

type Nueva = {
  slug: string
  titulo: string
  personaje: string
  obra: string
  tipo: 'figura' | 'busto' | 'diorama' | 'prop' | 'otro'
  escala?: '1/4' | '1/6' | '1/8' | '1/10' | 'otra'
  alturaCm?: number
  modoVenta: 'stock' | 'encargo' | 'cotizar'
  precio: number
  stock?: number
  plazoSemanas?: number
  parrafos: string[]
}

const NUEVAS: Nueva[] = [
  {
    slug: 'la-mascara',
    titulo: 'La Máscara',
    personaje: 'Stanley Ipkiss',
    obra: 'The Mask',
    tipo: 'figura',
    escala: '1/10',
    alturaCm: 18,
    modoVenta: 'encargo',
    precio: 380,
    plazoSemanas: 3,
    parrafos: [
      'Directamente del mundo de La Máscara, una figura que captura la energía, la actitud y la locura de uno de los personajes más reconocibles de los noventa. Una pose llena de movimiento y expresión, con ese toque de humor que lo hace imposible de confundir.',
      'Impresa en resina de alta definición para sacar el máximo detalle en el rostro, el cuerpo y el traje, con partes en resina transparente. La escala 1/10 entra en cualquier vitrina sin perder presencia.',
    ],
  },
  {
    slug: 'rocky',
    titulo: 'Rocky',
    personaje: 'Rocky',
    obra: 'Proyecto Hail Mary',
    tipo: 'figura',
    escala: 'otra',
    alturaCm: 14,
    modoVenta: 'stock',
    precio: 250,
    stock: 1,
    parrafos: [
      'Rocky, el científico eridiano de la novela de Andy Weir, esculpido en resina de alta precisión: su anatomía de estrella de cinco extremidades y el exoesqueleto mineral con textura de silicato.',
      'Pintado a mano con pátina y acabado geológico, buscando que se lea como roca y no como plástico pintado.',
    ],
  },
  {
    slug: 'rocky-mini',
    titulo: 'Rocky mini',
    personaje: 'Rocky',
    obra: 'Proyecto Hail Mary',
    tipo: 'figura',
    escala: 'otra',
    alturaCm: 7,
    modoVenta: 'stock',
    precio: 59,
    stock: 1,
    parrafos: [
      'La versión chica de Rocky, el científico eridiano de Proyecto Hail Mary. La misma anatomía de cinco extremidades y la misma textura rocosa, en un tamaño de escritorio.',
      'Resina de alta precisión, pintada a mano con pátina y efecto mineral.',
    ],
  },
  {
    slug: 'dr-doom',
    titulo: 'Máscara de Dr. Doom',
    personaje: 'Dr. Doom',
    obra: 'Avengers: Doomsday',
    tipo: 'prop',
    escala: 'otra',
    modoVenta: 'encargo',
    precio: 200,
    plazoSemanas: 2,
    parrafos: [
      'El conjunto de cosplay de Dr. Doom: máscara, capucha y emblemas con cadena. La máscara va impresa en 3D y pintada con acabado metálico realista, no en el gris plano de siempre.',
      'La capucha y la bufanda son de tela. Los emblemas y la cadena van impresos en 3D y pintados, con pin para llevarlos con cualquier atuendo.',
    ],
  },
]

/** Un richText de Lexical con los párrafos sueltos. */
function cuerpo(parrafos: string[]) {
  const base = { direction: 'ltr' as const, format: '' as const, indent: 0, version: 1 }
  return {
    root: {
      ...base,
      type: 'root',
      children: parrafos.map((t) => ({
        ...base,
        type: 'paragraph',
        textFormat: 0,
        children: [
          { type: 'text', text: t, format: 0, detail: 0, mode: 'normal', style: '', version: 1 },
        ],
      })),
    },
  }
}

const payload = await getPayload({ config })

let creadas = 0
let saltadas = 0

for (const n of NUEVAS) {
  const previa = await payload.find({
    collection: 'piezas',
    where: { slug: { equals: n.slug } },
    limit: 1,
    depth: 0,
  })
  if (previa.docs.length > 0) {
    console.log(`= ${n.slug.padEnd(14)} ya existe, la salto`)
    saltadas++
    continue
  }

  await payload.create({
    collection: 'piezas',
    data: {
      titulo: n.titulo,
      slug: n.slug,
      personaje: n.personaje,
      obra: n.obra,
      tipo: n.tipo,
      escala: n.escala,
      alturaCm: n.alturaCm,
      modoVenta: n.modoVenta,
      precio: n.precio,
      stock: n.stock,
      plazoSemanas: n.plazoSemanas,
      descripcion: cuerpo(n.parrafos),
    },
    // Sin portada todavía, y portada es obligatoria: nacen en borrador, que
    // además evita que salgan al catálogo sin foto. `npm run fotos:importar`
    // les engancha las fotos y las publica.
    draft: true,
  })
  console.log(`+ ${n.slug.padEnd(14)} creada en borrador — S/ ${n.precio}`)
  creadas++
}

// Segunda pasada: las que ya tienen foto salen de borrador. Se hace aquí y
// no en el importador de fotos porque ese recorre todo el catálogo, y
// publicar a ciegas sacaría al aire cualquier borrador que estés editando.
let publicadas = 0
for (const n of NUEVAS) {
  const r = await payload.find({
    collection: 'piezas',
    where: { slug: { equals: n.slug } },
    limit: 1,
    depth: 0,
  })
  const d = r.docs[0]
  if (!d || d._status !== 'draft' || !d.portada) continue
  await payload.update({
    collection: 'piezas',
    id: d.id,
    data: { _status: 'published' },
  })
  console.log(`^ ${n.slug.padEnd(14)} publicada`)
  publicadas++
}

console.log('')
console.log(`creadas   : ${creadas}`)
console.log(`saltadas  : ${saltadas}`)
console.log(`publicadas: ${publicadas}`)
if (creadas > 0) {
  console.log('')
  console.log('Nacen sin foto. Ahora:')
  console.log('  npm run fotos:preparar && npm run fotos:importar')
  console.log('  npx payload run src/crear-piezas-faltantes.ts   (para publicarlas)')
}
process.exit(0)
