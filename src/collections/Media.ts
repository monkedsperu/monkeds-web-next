import type { CollectionConfig } from 'payload'
import { publico, soloStaff } from '@/access'

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'Imagen', plural: 'Imagenes' },
  admin: { group: 'Contenido' },
  access: { read: publico, create: soloStaff, update: soloStaff, delete: soloStaff },
  upload: {
    mimeTypes: ['image/*'],
    // Los TIFF de 20 piezas no sirven en web: sharp los convierte a webp al subir.
    formatOptions: { format: 'webp', options: { quality: 82 } },
    imageSizes: [
      { name: 'thumb', width: 400, height: 400, position: 'centre' },
      { name: 'card', width: 800 },
      { name: 'full', width: 1600 },
    ],
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
      label: 'Texto alternativo',
      admin: { description: 'Describe la imagen. Lo lee Google y los lectores de pantalla.' },
    },
    { name: 'credito', type: 'text', label: 'Credito / fotografo' },
  ],
}
