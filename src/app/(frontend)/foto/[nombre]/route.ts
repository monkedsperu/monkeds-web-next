import { readFile, writeFile, mkdir } from 'fs/promises'
import path from 'path'
import sharp from 'sharp'

/**
 * Las fotos del catalogo y de los modelos, con la marca de agua puesta.
 *
 * La marca se compone al servir, no al subir. Asi vale para las 700 fotos
 * que ya estaban sin tocar ninguna, y si manana la marca queda fea se
 * cambia un numero y se borra la cache, en vez de haber quemado los
 * originales sin vuelta atras.
 *
 * Cada foto se procesa una sola vez: el resultado queda en .cache/marcas y
 * las siguientes peticiones lo leen de ahi. La URL incluye el tamano en el
 * nombre del archivo, que es inmutable, asi que el navegador tampoco vuelve
 * a pedirla.
 *
 * Esto no cierra la puerta del todo: quien escriba a mano la URL original
 * en /api/media/file/... sigue bajandose la foto limpia. Para eso habria
 * que quemar la marca en el archivo al subirlo, que es destructivo. Esto
 * cubre el caso real, que es el de alguien guardando la imagen con el boton
 * derecho desde la tienda.
 */

const CARPETA_MEDIA = path.join(process.cwd(), 'media')
const CARPETA_CACHE = path.join(process.cwd(), '.cache', 'marcas')

/**
 * Cuantas fotos se componen a la vez.
 *
 * sharp descomprime la imagen entera en memoria. Un rastreador que entre
 * en frio sobre las setecientas fotos del catalogo lanzaba setecientas
 * composiciones a la vez, y el servidor tiene dos gigas: se queda sin
 * memoria y pm2 reinicia el sitio. Con la cola, las peticiones esperan
 * unos milisegundos en vez de tumbar la maquina.
 *
 * Las que ya estan en cache no pasan por aqui: se leen del disco y
 * salen. La cola solo frena la primera vez de cada foto.
 */
const A_LA_VEZ = 2
let enCurso = 0
const cola: (() => void)[] = []

async function enTurno<T>(tarea: () => Promise<T>): Promise<T> {
  if (enCurso >= A_LA_VEZ) await new Promise<void>((seguir) => cola.push(seguir))
  enCurso++
  try {
    return await tarea()
  } finally {
    enCurso--
    cola.shift()?.()
  }
}

/** Nombres que Payload genera: letras, numeros, guiones, puntos. Nada mas. */
const NOMBRE_VALIDO = /^[A-Za-z0-9._-]+$/

/**
 * El texto, abajo a la derecha. Blanco con una sombra suave para que se lea
 * igual sobre una figura clara que sobre un fondo negro, y a media opacidad
 * para que no compita con la pieza.
 */
function marca(ancho: number, alto: number) {
  const cuerpo = Math.max(13, Math.round(ancho / 34))
  const margen = Math.round(ancho / 36)
  return Buffer.from(
    `<svg width="${ancho}" height="${alto}" xmlns="http://www.w3.org/2000/svg">
      <style>
        .m { font: 600 ${cuerpo}px -apple-system, "Segoe UI", Roboto, sans-serif;
             letter-spacing: ${(cuerpo * 0.02).toFixed(2)}px; }
      </style>
      <text class="m" x="${ancho - margen}" y="${alto - margen}" text-anchor="end"
        fill="#000" fill-opacity=".28" transform="translate(0 1.5)">monkeds.com</text>
      <text class="m" x="${ancho - margen}" y="${alto - margen}" text-anchor="end"
        fill="#fff" fill-opacity=".62">monkeds.com</text>
    </svg>`,
  )
}

async function marcar(origen: string) {
  const imagen = sharp(await readFile(origen))
  const { width, height } = await imagen.metadata()
  if (!width || !height) throw new Error('imagen sin medidas')
  return imagen
    .composite([{ input: marca(width, height), top: 0, left: 0 }])
    .webp({ quality: 82 })
    .toBuffer()
}

export async function GET(
  _peticion: Request,
  { params }: { params: Promise<{ nombre: string }> },
) {
  const { nombre } = await params
  if (!NOMBRE_VALIDO.test(nombre) || nombre.includes('..')) {
    return new Response('nombre no valido', { status: 400 })
  }

  const cache = path.join(CARPETA_CACHE, `${nombre}.webp`)
  let datos: Buffer
  try {
    datos = await readFile(cache)
  } catch {
    try {
      datos = await enTurno(() => marcar(path.join(CARPETA_MEDIA, nombre)))
    } catch {
      return new Response('no encontrada', { status: 404 })
    }
    // Si falla el guardado (disco lleno, permisos) se sirve igual: la marca
    // de agua no es motivo para dejar la tienda sin fotos.
    try {
      await mkdir(CARPETA_CACHE, { recursive: true })
      await writeFile(cache, datos)
    } catch {
      /* se volvera a generar en la siguiente peticion */
    }
  }

  return new Response(new Uint8Array(datos), {
    headers: {
      'Content-Type': 'image/webp',
      'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable',
    },
  })
}
