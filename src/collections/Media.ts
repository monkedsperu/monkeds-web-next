import type { CollectionConfig } from 'payload'
import { publico, soloStaff } from '@/access'

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'Imagen', plural: 'Imagenes' },
  admin: {
    group: 'Contenido',
    // El selector de vista tipo explorador de Windows, encima de la tabla.
    components: { beforeListTable: ['@/components/admin/VistaIconos#VistaIconos'] },
    // De diez en diez eran 18 paginas. En cuadricula caben muchas mas.
    pagination: { defaultLimit: 60, limits: [20, 60, 120, 300] },
  },
  // Con cientos de imagenes la tabla no sirve para buscar. La pestana
  // "Carpetas" las muestra en cuadricula y recuerda que vista elegiste.
  folders: true,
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
