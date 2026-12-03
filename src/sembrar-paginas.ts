/**
 * Carga en la coleccion Paginas los textos que antes vivian en el codigo.
 *
 *   npm run paginas:sembrar
 *
 * Se puede correr las veces que haga falta: si la pagina ya existe la salta,
 * para no pisar lo que hayas escrito despues en el panel. Con --forzar vuelve
 * a escribir todas, descartando los cambios hechos en el panel.
 */
import { getPayload } from 'payload'
import config from '@payload-config'
import { PAGINAS } from '@/contenido/legal'

type Bloque = { h?: string; p?: string; lista?: string[]; cita?: string }
type Entrada = { slug: string; titulo: string; ojo: string; resumen?: string; bloques: Bloque[] }

const FORZAR = process.argv.includes('--forzar')

// ── Lexical a mano ────────────────────────────────────────────────────────
// El editor guarda un arbol de nodos. Son cuatro formas y las escribimos
// directo, que es mas corto que arrastrar el editor entero a un script.

type Nodo = { [k: string]: unknown; type: string; version: number }
const BASE = { direction: 'ltr', format: '', indent: 0, version: 1 } as const

/** Parte el texto en trozos, marcando **negrita** y *cursiva*. */
function inline(s: string): Nodo[] {
  const trozos: Nodo[] = []
  const re = /\*\*(.+?)\*\*|\*(.+?)\*/g
  let i = 0
  let m: RegExpExecArray | null
  const texto = (t: string, format = 0): Nodo => ({
    type: 'text',
    text: t,
    format,
    detail: 0,
    mode: 'normal',
    style: '',
    version: 1,
  })
  while ((m = re.exec(s)) !== null) {
    if (m.index > i) trozos.push(texto(s.slice(i, m.index)))
    trozos.push(texto(m[1] ?? m[2], m[1] ? 1 : 2))
    i = re.lastIndex
  }
  if (i < s.length) trozos.push(texto(s.slice(i)))
  return trozos.length > 0 ? trozos : [texto(s)]
}

const parrafo = (t: string): Nodo => ({ ...BASE, type: 'paragraph', textFormat: 0, children: inline(t) })
const titulo2 = (t: string): Nodo => ({ ...BASE, type: 'heading', tag: 'h2', children: inline(t) })
const cita = (t: string): Nodo => ({ ...BASE, type: 'quote', children: inline(t) })
const vinetas = (items: string[]): Nodo => ({
  ...BASE,
  type: 'list',
  listType: 'bullet',
  tag: 'ul',
  start: 1,
  children: items.map((t, i) => ({ ...BASE, type: 'listitem', value: i + 1, children: inline(t) })),
})

function aLexical(bloques: Bloque[]) {
  const hijos: Nodo[] = []
  for (const b of bloques) {
    if (b.h) hijos.push(titulo2(b.h))
    if (b.p) hijos.push(parrafo(b.p))
    if (b.cita) hijos.push(cita(b.cita))
    if (b.lista) hijos.push(vinetas(b.lista))
  }
  return { root: { ...BASE, type: 'root', children: hijos } }
}

// ── Quienes somos ─────────────────────────────────────────────────────────
// Las demas paginas salen de src/contenido/legal.ts. Esta estaba escrita
// directo en el JSX de la ruta, asi que su texto va aqui.

const NOSOTROS: Entrada = {
  slug: 'nosotros',
  titulo: 'Quiénes somos',
  ojo: 'De coleccionistas, para coleccionistas',
  resumen:
    'En Monkeds nacimos en el corazón de Lima, Perú, impulsados por una pasión compartida: el amor por el coleccionismo, la cultura pop y la escultura digital.',
  bloques: [
    {
      p: 'Como coleccionistas, notamos una realidad recurrente en la comunidad: miles de entusiastas de la impresión 3D adquieren o imprimen piezas increíbles que terminan olvidadas en un estante en color gris neutro, simplemente porque el proceso de post-procesamiento y pintura técnica requiere herramientas, tiempo y años de práctica.',
    },
    {
      p: 'Por otro lado, sabemos que un verdadero coleccionista no busca un trozo de plástico inacabado; busca una **pieza de exhibición**, una obra con presencia, sombreados detallados y acabados *premium* que dé orgullo presumir en cualquier vitrina.',
    },
    { cita: 'Decidimos resolver ese problema.' },
    { h: 'Cómo trabajamos' },
    {
      p: 'Nos dices el personaje. Buscamos los modelos 3D disponibles, elegimos juntos la versión y la escala, y te pasamos un presupuesto cerrado. Recién entonces empieza la producción: impresión en resina de alta definición, limpieza, curado, imprimado y pintado con aerógrafo y pincel. Si el modelo no existe, lo esculpimos desde cero.',
    },
    {
      p: 'El acabado es lo que separa una impresión 3D de una pieza de colección, y ahí es donde ponemos las horas: capas translúcidas, sombras, textura, los ojos. Es lento y no se puede automatizar; por eso una figura tarda semanas y no días.',
    },
    { h: 'La empresa' },
    {
      p: 'Monkeds es la marca comercial de **Smart Craft S.A.C.**, RUC 20615909450. Somos empresa formal: emitimos boleta y factura, trabajamos desde nuestro taller en Breña y enviamos a todo el Perú.',
    },
  ],
}

// ── Inicio ────────────────────────────────────────────────────────────────
// La cabecera del home. Las piezas de la rotacion se eligen por su altura,
// para que la regla marque alturas distintas en cada vuelta.

const INICIO = {
  titulo1: 'Detalle',
  titulo2: 'de museo',
  subtitulo: aLexical([
    {
      p: '**Figuras de colección** impresas en resina de alta definición y pintadas **a mano, con aerógrafo y pincel**. Tú eliges el personaje y la escala; nosotros hacemos el resto.',
    },
  ]),
  textoCatalogo: 'Ver piezas',
  textoWhatsapp: 'Pedir la mía',
  garantias: [
    { icono: 'pincel' as const, titulo: 'Pintado a mano', detalle: 'en taller propio' },
    { icono: 'recibo' as const, titulo: 'Boleta y factura', detalle: 'empresa formal' },
    { icono: 'camara' as const, titulo: 'Fotos de cada etapa', detalle: 'mientras la hacemos' },
    { icono: 'yape' as const, titulo: 'Adelanto del 50%', detalle: 'saldo al terminar' },
  ],
  segundos: 5,
}

/** 38, 44, 30 y 17 cm: cuatro marcas distintas en la regla. Las cuatro
 *  portadas son verticales, que es lo que pide el marco 3/4 del inicio. */
const PIEZAS_INICIO = [
  'diorama-tortugas-ninja',
  'sylvanas-windrunner',
  'cammy-white',
  'michael-jackson',
]

// ── Carga ─────────────────────────────────────────────────────────────────

const payload = await getPayload({ config })
const entradas: Entrada[] = [NOSOTROS, ...PAGINAS]

let creadas = 0
let pisadas = 0
let saltadas = 0

for (const e of entradas) {
  const previa = await payload.find({
    collection: 'paginas',
    where: { slug: { equals: e.slug } },
    limit: 1,
    depth: 0,
  })
  const datos = {
    titulo: e.titulo,
    slug: e.slug,
    ojo: e.ojo,
    resumen: e.resumen ?? null,
    cuerpo: aLexical(e.bloques),
    _status: 'published' as const,
  }

  if (previa.docs.length > 0) {
    if (!FORZAR) {
      console.log(`= ${e.slug.padEnd(24)} ya existe, la salto`)
      saltadas++
      continue
    }
    await payload.update({ collection: 'paginas', id: previa.docs[0].id, data: datos })
    console.log(`~ ${e.slug.padEnd(24)} reescrita`)
    pisadas++
  } else {
    await payload.create({ collection: 'paginas', data: datos })
    console.log(`+ ${e.slug.padEnd(24)} creada`)
    creadas++
  }
}

// El inicio es un global: no hay nada que duplicar, se escribe si esta vacio.
// Se mira garantias y no el titular, porque el titular tiene defaultValue y
// findGlobal lo devuelve aunque nadie haya guardado nunca.
const inicio = await payload.findGlobal({ slug: 'portada', depth: 0 })
if ((inicio.garantias ?? []).length === 0 || FORZAR) {
  const ids: number[] = []
  for (const slug of PIEZAS_INICIO) {
    const r = await payload.find({
      collection: 'piezas',
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 0,
    })
    if (r.docs.length > 0) ids.push(r.docs[0].id)
    else console.warn(`  no encuentro la pieza ${slug}, la salto`)
  }
  await payload.updateGlobal({ slug: 'portada', data: { ...INICIO, piezas: ids } })
  console.log(`+ inicio${' '.repeat(18)}${ids.length} piezas en la rotación`)
} else {
  console.log('= inicio                   ya tiene contenido, lo salto')
}

console.log('')
console.log(`creadas   : ${creadas}`)
console.log(`reescritas: ${pisadas}`)
console.log(`saltadas  : ${saltadas}`)
process.exit(0)
