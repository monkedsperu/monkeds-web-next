/**
 * Carga inicial: configuración, precios y el catálogo real de Monkeds.
 * Se corre con:  npx payload run src/seed.ts
 * Es idempotente: si una pieza ya existe (mismo slug), la salta.
 */
import path from 'path'
import { getPayload } from 'payload'
import config from '@payload-config'
import { slugify } from './fields/slug'

const RAIZ = process.cwd()
const FOTOS = [
  { archivo: '2026_products_cammy_1.avif', alt: 'Figura de resina pintada a mano sobre fondo negro' },
  { archivo: '2026_products_goliath_1.avif', alt: 'Figura de resina con alas desplegadas sobre fondo negro' },
  { archivo: '2026_products_arthas_1.avif', alt: 'Figura de resina de un guerrero sobre fondo negro' },
  { archivo: '2026_products_tnmt_10.avif', alt: 'Diorama de resina con cuatro figuras sobre fondo negro' },
]

type Fila = [string, string, 'figura' | 'busto' | 'diorama', string, number, number, 0 | 1, number?]
/* titulo, obra, tipo, escala, altura cm, precio, en stock, precio antes (oferta) */
const CATALOGO: Fila[] = [
  ['Cammy White', 'Street Fighter', 'figura', '1/6', 30, 350, 1],
  ['Goliath', 'Las Gárgolas', 'figura', '1/6', 32, 650, 1],
  ['Busto Hellboy', 'Anung Un Rama', 'busto', 'otra', 28, 1500, 1],
  ['Diorama Tortugas Ninja', 'TMNT', 'diorama', '1/8', 38, 1750, 0],
  ['Arthas Menethil', 'Warcraft', 'figura', '1/6', 34, 1400, 0],
  ['Scarlet Witch', 'Marvel Comics', 'figura', '1/6', 30, 690, 1],
  ['Peter B. Parker y Mayday', 'Spider-Man: Across the Spider-Verse', 'figura', '1/8', 26, 650, 1],
  ['Hulk', 'Marvel Comics', 'figura', '1/8', 25, 600, 1, 750],
  ['Sylvanas Windrunner', 'World of Warcraft', 'figura', '1/4', 44, 900, 0],
  ['Kratos', 'God of War Ragnarök', 'figura', '1/6', 31, 550, 0],
  ['Jinx', 'Arcane', 'figura', '1/6', 29, 550, 0],
  ['Morrigan', 'Darkstalkers', 'figura', '1/6', 30, 450, 0],
  ['Sung Jin-Woo', 'Solo Leveling', 'figura', '1/6', 30, 420, 0],
  ['Fellbeast', 'El Señor de los Anillos', 'diorama', '1/10', 24, 390, 1, 490],
  ['Asuka Langley', 'Neon Genesis Evangelion', 'figura', '1/8', 22, 350, 1, 440],
  ['Androide 18', 'Dragon Ball Z', 'figura', '1/8', 21, 300, 0],
  ['Lujuria', 'Fullmetal Alchemist', 'figura', '1/8', 23, 300, 0],
  ['Winry Rockbell', 'Fullmetal Alchemist', 'figura', '1/8', 22, 290, 0],
  ['Kabuterimon', 'Digimon Adventure', 'figura', '1/10', 18, 250, 0],
  ['USS Enterprise NCC-1701-D', 'Star Trek', 'diorama', 'otra', 20, 250, 0],
  ['Lucy', 'Cyberpunk: Edgerunners', 'figura', '1/10', 18, 180, 1, 230],
  ['Michael Jackson', 'Rey del Pop', 'figura', '1/10', 17, 80, 1],
  ['Grogu', 'The Mandalorian', 'figura', 'otra', 16, 70, 0],
]

const parrafo = (texto: string) => ({
  root: {
    type: 'root' as const,
    direction: 'ltr' as const,
    format: '' as const,
    indent: 0,
    version: 1,
    children: [
      {
        type: 'paragraph',
        direction: 'ltr' as const,
        format: '' as const,
        indent: 0,
        version: 1,
        children: [{ type: 'text', detail: 0, format: 0, mode: 'normal', style: '', text: texto, version: 1 }],
      },
    ],
  },
})

export async function seed() {
  const payload = await getPayload({ config })

  // ── Imágenes ──────────────────────────────────────────────
  const media: number[] = []
  for (const f of FOTOS) {
    const existe = await payload.find({
      collection: 'media',
      where: { filename: { like: f.archivo.replace('.avif', '') } },
      limit: 1,
    })
    if (existe.docs[0]) {
      media.push(existe.docs[0].id)
      payload.logger.info(`imagen ya estaba: ${f.archivo}`)
      continue
    }
    const doc = await payload.create({
      collection: 'media',
      data: { alt: f.alt },
      filePath: path.join(RAIZ, 'public', 'muestras', f.archivo),
    })
    media.push(doc.id)
    payload.logger.info(`imagen subida: ${f.archivo}`)
  }

  // ── Configuración ─────────────────────────────────────────
  await payload.updateGlobal({
    slug: 'configuracion',
    data: {
      marca: 'Monkeds',
      tagline: 'Detalle de museo, hecho a pedido',
      descripcionCorta:
        'Figuras de colección en resina, impresión 3D de alta definición y pintado artesanal. Hechas a pedido en Perú.',
      whatsapp: '51933005573',
      horarioNota: 'Te respondemos en cuanto podamos.',
      instagram: 'https://www.instagram.com/monkeds.pe/',
      facebook: 'https://www.facebook.com/monkeds.pe/',
      cults3d: 'https://cults3d.com/es/usuarios/monkar/modelos-3d',
      razonSocial: 'Smart Craft S.A.C.',
    },
  })
  payload.logger.info('configuracion lista')

  // Los precios se guardan con sus valores por defecto del esquema.
  await payload.updateGlobal({ slug: 'precios', data: {} })
  payload.logger.info('precios listos')

  // ── Catálogo ──────────────────────────────────────────────
  let creadas = 0
  for (const [i, fila] of CATALOGO.entries()) {
    const [titulo, obra, tipo, escala, alturaCm, precio, enStock, precioAntes] = fila
    const slug = slugify(titulo)

    const existe = await payload.find({ collection: 'piezas', where: { slug: { equals: slug } }, limit: 1 })
    if (existe.docs[0]) continue

    const portada = media[i % media.length]
    const otras = [media[(i + 1) % media.length], media[(i + 2) % media.length]]
    const tipoTxt = tipo === 'diorama' ? 'Diorama' : tipo === 'busto' ? 'Busto' : 'Figura'

    await payload.create({
      collection: 'piezas',
      data: {
        titulo,
        slug,
        obra,
        personaje: titulo,
        tipo,
        escala: escala as 'otra',
        alturaCm,
        descripcion: parrafo(
          `${tipoTxt} de ${obra}, impresa en resina de alta definición y pintada a mano con aerógrafo y pincel. ` +
            `Mide ${alturaCm} cm con la base puesta${escala !== 'otra' ? `, escala ${escala}` : ''}. ` +
            (enStock
              ? 'Está terminada y lista para enviar.'
              : 'Se hace por encargo: la producimos para ti desde cero.'),
        ),
        modoVenta: enStock ? 'stock' : 'encargo',
        precio,
        precioAntes: precioAntes ?? null,
        stock: enStock ? 1 : 0,
        plazoSemanas: precio > 900 ? 6 : 4,
        destacada: i < 4,
        yaVendida: !enStock,
        portada,
        galeria: otras.map((imagen) => ({ imagen })),
        proceso: [{ imagen: media[(i + 3) % media.length], etapa: 'pintado', nota: 'Pintado a mano' }],
        _status: 'published',
      },
    })
    creadas++
  }

  payload.logger.info(`catalogo: ${creadas} piezas nuevas, ${CATALOGO.length - creadas} ya estaban`)

  // ── Modelo 3D de ejemplo ──────────────────────────────────
  // Muestra el flujo completo de un STL a la venta. El STL adjunto es un cubo
  // de 20 mm de verdad (valido, abre en cualquier laminador) puesto como
  // marcador: reemplazalo por el archivo real antes de cobrarlo.
  const slugModelo = 'robot-scooter-kit'
  const yaEsta = await payload.find({
    collection: 'modelos',
    where: { slug: { equals: slugModelo } },
    limit: 1,
  })

  if (yaEsta.docs[0]) {
    payload.logger.info('modelo de ejemplo ya estaba')
  } else {
    const render = await payload.create({
      collection: 'media',
      data: { alt: 'Render del robot en scooter con todas sus piezas sobre la cama de impresion' },
      filePath: path.join(RAIZ, 'public', 'muestras', 'modelo_scooter_bed.png'),
    })
    const stl = await payload.create({
      collection: 'archivos-modelo',
      data: { nota: 'Marcador: cubo de calibracion de 20 mm. Reemplazar por el STL real.' },
      filePath: path.join(RAIZ, 'public', 'muestras', 'monkeds-ejemplo.stl'),
    })
    await payload.create({
      collection: 'modelos',
      data: {
        titulo: 'Robot en scooter — kit multipieza',
        slug: slugModelo,
        descripcion: parrafo(
          'Kit de 30 piezas para imprimir y armar: carrocería, ruedas con llantas separadas, ' +
            'casco, manubrio y la base de exhibición. Las piezas van sueltas en la cama y ' +
            'encajan a presión, sin pegamento y sin soportes en las caras vistas. ' +
            'Pensado para resina, pero sale bien en filamento a 0.12 mm.',
        ),
        portada: render.id,
        archivos: [{ archivo: stl.id, etiqueta: 'Kit completo (STL)' }],
        precio: 45,
        activo: true,
        licencia: 'personal',
      },
    })
    payload.logger.info('modelo de ejemplo creado')
  }

  // ── Aviso emergente ───────────────────────────────────────
  // Un aviso de ejemplo, apagado a proposito: queda listo para que el
  // admin solo marque la casilla de encendido.
  const { totalDocs: avisos } = await payload.count({ collection: 'aviso' })
  if (avisos === 0) {
    await payload.create({
      collection: 'aviso',
      data: {
        activo: false,
        tipo: 'descuento',
        etiqueta: 'Oferta',
        titulo: 'Piezas en oferta este mes',
        mensaje: [
          'Tenemos algunas figuras terminadas con descuento, listas para enviar.',
          'Escribe el texto que quieras: esto se edita en el panel.',
        ].join('\n'),
        donde: 'portada',
        retrasoSeg: 3,
        botonTexto: 'Ver las ofertas',
        botonEnlace: '/catalogo?filtro=oferta',
      },
    })
    payload.logger.info('aviso de ejemplo creado (apagado)')
  }

  payload.logger.info('seed terminado')
}

await seed()
