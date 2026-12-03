import type { CollectionConfig } from 'payload'
import { soloStaff } from '@/access'

/**
 * Los textos de las paginas fijas: quienes somos, terminos, preguntas
 * frecuentes, privacidad, cambios y devoluciones, libro de reclamaciones.
 *
 * Antes vivian en src/contenido/legal.ts y habia que tocar codigo para
 * cambiar una coma. Ese archivo quedo solo como semilla: la fuente real
 * es esta coleccion. Para volver a cargar los textos originales:
 *
 *   npm run paginas:sembrar
 */

/** La URL publica de una pagina. Quienes somos tiene ruta propia. */
export const rutaDePagina = (slug: string) =>
  slug === 'nosotros' ? '/nosotros' : `/legal/${slug}`

/**
 * Las paginas se prerenderizan en el build, asi que un cambio en el panel no
 * se ve hasta que Next reconstruye esa ruta. Esto se la marca al guardar.
 *
 * El import es dinamico y va envuelto: los scripts de `payload run` cargan
 * esta coleccion fuera de Next, donde no hay nada que revalidar.
 */
async function revalidar(slug: string) {
  try {
    const { revalidatePath } = await import('next/cache')
    revalidatePath(rutaDePagina(slug))
  } catch {
    /* fuera de Next no hay cache que invalidar */
  }
}

export const Paginas: CollectionConfig = {
  slug: 'paginas',
  labels: { singular: 'Página', plural: 'Páginas' },
  admin: {
    useAsTitle: 'titulo',
    defaultColumns: ['titulo', 'slug', '_status', 'updatedAt'],
    group: 'Contenido',
    description:
      'Los textos de las páginas fijas. La dirección de cada una depende de su slug, así que no lo cambies si ya está enlazada desde el pie.',
  },
  access: {
    // El publico solo ve lo publicado; el staff ve borradores tambien.
    read: ({ req }) => (req.user ? true : { _status: { equals: 'published' } }),
    create: soloStaff,
    update: soloStaff,
    delete: soloStaff,
  },
  versions: { drafts: true },
  hooks: {
    afterChange: [async ({ doc }) => void (await revalidar(String(doc.slug)))],
    afterDelete: [async ({ doc }) => void (await revalidar(String(doc.slug)))],
  },
  fields: [
    { name: 'titulo', type: 'text', required: true, label: 'Título' },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      label: 'Slug (parte final de la URL)',
      admin: {
        description:
          'Ej. "terminos" se publica en /legal/terminos. El slug "nosotros" es el especial: se publica en /nosotros.',
      },
    },
    {
      name: 'ojo',
      type: 'text',
      label: 'Antetítulo',
      admin: { description: 'El texto chico que va al costado del título.' },
    },
    {
      name: 'resumen',
      type: 'textarea',
      label: 'Entrada',
      admin: { description: 'El primer párrafo, que sale en letra más grande. Opcional.' },
    },
    {
      name: 'cuerpo',
      type: 'richText',
      required: true,
      label: 'Texto',
      admin: {
        description:
          'Los subtítulos van como Encabezado 2. Si la página tiene cuatro o más, cada uno sale en la web como un desplegable con su texto adentro, y el primero aparece abierto; con menos, el texto se lee de corrido. La cita se usa para la frase destacada con la barra amarilla al costado.',
      },
    },
  ],
}
