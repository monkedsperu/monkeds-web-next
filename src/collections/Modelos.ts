import type { CollectionConfig } from 'payload'
import { soloStaff } from '@/access'
import { slugField } from '@/fields/slug'
import { revalidar } from '@/lib/revalidar'

/**
 * Archivos STL a la venta.
 *
 * Ojo con lo que decia aqui antes: hablaba de una ruta /api/descargar que
 * comprobaba la compra. Esa ruta no existe y nunca se escribio. Hoy un STL
 * se vende y se manda por WhatsApp a mano, igual que todo lo demas, y la
 * colección Licencias es el cuaderno donde se apunta quien compro que.
 *
 * Lo que si es cierto, y es lo que importa: esta colección tiene `read`
 * cerrado a staff, asi que los archivos no se bajan sin estar logueado. El
 * dia que exista la tienda, la descarga ira por una ruta propia que
 * compruebe la licencia; mientras tanto, nadie llega a ellos desde fuera.
 */
export const ArchivosModelo: CollectionConfig = {
  slug: 'archivos-modelo',
  labels: { singular: 'Archivo STL', plural: 'Archivos STL' },
  admin: { group: 'Catálogo digital', hidden: ({ user }) => !user },
  access: { read: soloStaff, create: soloStaff, update: soloStaff, delete: soloStaff },
  upload: {
    mimeTypes: ['model/stl', 'application/sla', 'application/octet-stream', 'application/zip'],
    disableLocalStorage: false,
  },
  fields: [{ name: 'nota', type: 'text', label: 'Nota' }],
}

export const Modelos: CollectionConfig = {
  slug: 'modelos',
  labels: { singular: 'Modelo 3D', plural: 'Modelos 3D' },
  admin: {
    useAsTitle: 'titulo',
    defaultColumns: ['titulo', 'precio', 'precioAntes', 'activo'],
    group: 'Catálogo digital',
    description: 'STL a la venta. Se cobran y se envian por WhatsApp: todavia no hay descarga automatica.',
  },
  access: {
    read: ({ req }) => (req.user ? true : { activo: { equals: true } }),
    create: soloStaff,
    update: soloStaff,
    delete: soloStaff,
  },
  /**
   * /modelos se prerenderiza en el build. Sin esto, marcar "Visible en la
   * tienda" guarda el dato pero el visitante sigue viendo la lista vieja.
   */
  hooks: {
    afterChange: [({ doc }) => void revalidar('/modelos', `/modelo/${doc.slug}`)],
    afterDelete: [({ doc }) => void revalidar('/modelos', `/modelo/${doc.slug}`)],
  },
  fields: [
    { name: 'titulo', type: 'text', required: true, label: 'Titulo' },
    { name: 'descripcion', type: 'richText', label: 'Descripcion' },
    {
      name: 'portada',
      type: 'upload',
      relationTo: 'media',
      required: true,
      label: 'Render / foto de portada',
    },
    {
      name: 'galeria',
      type: 'array',
      label: 'Galeria',
      fields: [{ name: 'imagen', type: 'upload', relationTo: 'media', required: true }],
    },
    {
      /*
       * Que trae el pack, no el pack.
       *
       * De esta lista, al visitante solo le llega la etiqueta: la web
       * enseña "Cuerpo, Base, Presupported" y cuenta cuantos son. El
       * archivo subido no se sirve en ninguna parte, porque no hay ruta de
       * descarga -- el STL se cobra y se manda por WhatsApp a mano.
       *
       * Por eso no se obliga a subirlo. Obligar a adjuntar un STL de cien
       * megas para poder publicar la ficha es pedir trabajo por un archivo
       * que nadie va a bajar de aqui. Subirlo sigue valiendo para tenerlo
       * guardado en un sitio, pero es una comodidad, no un requisito.
       *
       * Si algun dia existe la tienda con descarga automatica, lo que
       * vuelve a ser obligatorio es el archivo, y entonces tendra sentido.
       */
      name: 'archivos',
      type: 'array',
      label: 'Archivos incluidos',
      admin: {
        description:
          'Lo que recibe el cliente, una linea por archivo. Es lo que sale en la ficha; el STL en si se lo mandas por WhatsApp.',
      },
      fields: [
        {
          name: 'etiqueta',
          type: 'text',
          label: 'Que es',
          admin: { description: 'Ej. Cuerpo, Base, Presupported. Esto es lo que lee el cliente.' },
        },
        {
          name: 'archivo',
          type: 'upload',
          relationTo: 'archivos-modelo',
          label: 'El STL (opcional)',
          admin: {
            description:
              'Solo para tenerlo guardado aqui. La web no lo ofrece: no hay descarga automatica.',
          },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'precio',
          type: 'number',
          required: true,
          min: 0,
          label: 'Precio (S/)',
          admin: { width: '33%' },
        },
        {
          name: 'precioAntes',
          type: 'number',
          min: 0,
          label: 'Precio anterior (S/)',
          admin: {
            width: '33%',
            description: 'Solo si esta en oferta: la web lo tacha y calcula el descuento.',
          },
          validate: (valor: unknown, { siblingData }: { siblingData: unknown }) => {
            const antes = typeof valor === 'number' ? valor : null
            const precio = (siblingData as { precio?: number | null })?.precio
            if (antes && precio && antes <= precio) {
              return 'El precio anterior tiene que ser mayor que el actual.'
            }
            return true
          },
        },
        {
          name: 'activo',
          type: 'checkbox',
          defaultValue: true,
          label: 'Visible en la tienda',
          admin: { width: '34%' },
        },
      ],
    },
    {
      name: 'licencia',
      type: 'select',
      required: true,
      defaultValue: 'personal',
      label: 'Licencia',
      options: [
        { label: 'Uso personal', value: 'personal' },
        { label: 'Uso comercial', value: 'comercial' },
      ],
    },
    slugField('titulo'),
  ],
}

/**
 * Compras de modelos: el cuaderno de quien compro que.
 *
 * Hoy se llena a mano despues de cobrar por Yape, y sirve para saber a
 * quien reenviarle el archivo si lo pierde. El dia que haya tienda, es
 * tambien lo que autorizara la descarga.
 */
export const Licencias: CollectionConfig = {
  slug: 'licencias',
  labels: { singular: 'Licencia vendida', plural: 'Licencias vendidas' },
  admin: {
    useAsTitle: 'id',
    defaultColumns: ['comprador', 'modelo', 'pagado', 'createdAt'],
    group: 'Catálogo digital',
  },
  access: {
    read: ({ req }) => {
      if (!req.user) return false
      const roles = (req.user as { roles?: string[] }).roles ?? []
      if (roles.includes('admin') || roles.includes('superadmin')) return true
      return { comprador: { equals: req.user.id } }
    },
    create: soloStaff,
    update: soloStaff,
    delete: soloStaff,
  },
  fields: [
    { name: 'comprador', type: 'relationship', relationTo: 'users', required: true, label: 'Comprador' },
    { name: 'modelo', type: 'relationship', relationTo: 'modelos', required: true, label: 'Modelo' },
    {
      name: 'pagado',
      type: 'checkbox',
      defaultValue: false,
      label: 'Pago confirmado',
      admin: { description: 'Mientras este sin marcar, la descarga esta bloqueada.' },
    },
    { name: 'montoPagado', type: 'number', min: 0, label: 'Monto pagado (S/)' },
    { name: 'descargas', type: 'number', defaultValue: 0, label: 'Veces descargado', admin: { readOnly: true } },
  ],
}
