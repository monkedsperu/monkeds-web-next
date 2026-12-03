import type { GlobalConfig } from 'payload'
import { soloStaff } from '@/access'

/**
 * La cabecera del inicio: titular, bajada, botones, las cuatro garantias y
 * las piezas que se van turnando en la foto.
 *
 * Es un global y no una pagina de texto porque son campos con forma propia,
 * no prosa: el titular va en dos lineas con distinto color y la rotacion
 * necesita piezas de verdad para sacar de ellas la foto, la escala y la
 * altura que marca la regla.
 */

const ICONOS = [
  'pincel',
  'recibo',
  'camara',
  'yape',
  'reloj',
  'caja',
  'camion',
  'check',
  'ojo',
  'lupa',
  'figura',
  'impresion',
  'pintado',
  'modelado',
]

async function revalidarInicio() {
  try {
    const { revalidatePath } = await import('next/cache')
    revalidatePath('/')
  } catch {
    /* fuera de Next no hay cache que invalidar */
  }
}

export const Portada: GlobalConfig = {
  slug: 'portada',
  label: 'Inicio (cabecera)',
  admin: {
    group: 'Contenido',
    description: 'Lo primero que se ve al entrar a monkeds.com.',
  },
  access: { read: () => true, update: soloStaff },
  hooks: { afterChange: [async () => void (await revalidarInicio())] },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'titulo1',
          type: 'text',
          required: true,
          defaultValue: 'Detalle',
          label: 'Titular, primera línea',
          admin: { width: '50%' },
        },
        {
          name: 'titulo2',
          type: 'text',
          required: true,
          defaultValue: 'de museo',
          label: 'Titular, segunda línea',
          admin: { width: '50%', description: 'Sale en gris, debajo de la primera.' },
        },
      ],
    },
    {
      name: 'subtitulo',
      type: 'richText',
      label: 'Bajada',
      admin: { description: 'El párrafo bajo el titular. Lo que marques en negrita resalta.' },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'textoCatalogo',
          type: 'text',
          defaultValue: 'Ver piezas',
          label: 'Botón al catálogo',
          admin: { width: '50%' },
        },
        {
          name: 'textoWhatsapp',
          type: 'text',
          defaultValue: 'Pedir la mía',
          label: 'Botón de WhatsApp',
          admin: { width: '50%' },
        },
      ],
    },
    {
      name: 'garantias',
      type: 'array',
      label: 'Garantías',
      maxRows: 6,
      admin: { description: 'Las líneas cortas bajo los botones. Lo verificable, nada de sellos.' },
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'icono',
              type: 'select',
              options: ICONOS,
              defaultValue: 'check',
              required: true,
              label: 'Icono',
              admin: { width: '25%' },
            },
            {
              name: 'titulo',
              type: 'text',
              required: true,
              label: 'Qué',
              admin: { width: '40%' },
            },
            {
              name: 'detalle',
              type: 'text',
              label: 'Detalle',
              admin: { width: '35%' },
            },
          ],
        },
      ],
    },
    {
      name: 'piezas',
      type: 'relationship',
      relationTo: 'piezas',
      hasMany: true,
      maxRows: 6,
      label: 'Piezas de la foto',
      admin: {
        description:
          'Se van turnando con un fundido. De cada una salen la foto, el nombre, la escala y la altura que marca la regla. Elige piezas con portada vertical y de alturas distintas, para que la regla se mueva. Con una sola, la foto queda fija; si lo dejas vacío usa las destacadas.',
      },
    },
    {
      name: 'segundos',
      type: 'number',
      defaultValue: 5,
      min: 2,
      max: 30,
      label: 'Segundos por foto',
    },
  ],
}
