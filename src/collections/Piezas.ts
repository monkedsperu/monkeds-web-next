import type { CollectionConfig } from 'payload'
import { soloStaff } from '@/access'
import { slugField } from '@/fields/slug'
import { revalidar } from '@/lib/revalidar'

export const Piezas: CollectionConfig = {
  slug: 'piezas',
  labels: { singular: 'Pieza', plural: 'Piezas' },
  admin: {
    useAsTitle: 'titulo',
    // La celda de un campo upload ya pinta la miniatura sola. Va segunda y no
    // primera porque Payload enlaza al documento desde la primera columna, y
    // se busca por titulo.
    defaultColumns: ['titulo', 'portada', 'tipo', 'escala', 'modoVenta', 'precio', 'destacada'],
    group: 'Catálogo',
    components: { beforeListTable: ['@/components/admin/VistaIconos#VistaIconos'] },
    pagination: { defaultLimit: 50, limits: [20, 50, 100] },
    description:
      'El catalogo publico. Una pieza vendida se queda como portafolio y se puede volver a pedir.',
  },
  access: {
    // El publico solo ve lo publicado; el staff ve borradores tambien.
    read: ({ req }) => (req.user ? true : { _status: { equals: 'published' } }),
    create: soloStaff,
    update: soloStaff,
    delete: soloStaff,
  },
  // Pestana "Carpetas": cuadricula de miniaturas y boton para alternar vistas.
  folders: true,
  /*
   * `maxPerDoc` porque sin techo esto crece para siempre: veintisiete
   * piezas ya habian generado ciento veintitres versiones y seiscientas
   * veintiseis filas de galeria frente a las ciento cincuenta y nueve
   * vivas. Diez versiones por pieza es mas de lo que nadie va a mirar.
   */
  versions: { drafts: true, maxPerDoc: 10 },
  /*
   * La portada y la ficha se prerenderizan. Sin esto, publicar una pieza o
   * cambiarle el precio guarda el dato pero el visitante sigue viendo el
   * HTML viejo: el fallo que ya paso con los modelos 3D.
   */
  hooks: {
    afterChange: [({ doc }) => void revalidar('/', `/pieza/${doc.slug}`)],
    afterDelete: [({ doc }) => void revalidar('/', `/pieza/${doc.slug}`)],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Pieza',
          fields: [
            { name: 'titulo', type: 'text', required: true, label: 'Titulo' },
            {
              name: 'personaje',
              type: 'text',
              label: 'Personaje',
              admin: { description: 'Ej. Goliath, Cammy White, Hellboy' },
            },
            {
              name: 'obra',
              type: 'text',
              index: true,
              label: 'Obra / franquicia',
              admin: {
                description:
                  'Ej. Las Gargolas, Street Fighter. Texto libre por ahora; cuando tengas volumen lo pasamos a categorias.',
              },
            },
            {
              name: 'tipo',
              type: 'select',
              required: true,
              defaultValue: 'figura',
              label: 'Tipo',
              options: [
                { label: 'Figura', value: 'figura' },
                { label: 'Busto', value: 'busto' },
                { label: 'Diorama', value: 'diorama' },
                { label: 'Prop / replica', value: 'prop' },
                { label: 'Otro', value: 'otro' },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'escala',
                  type: 'select',
                  label: 'Escala',
                  admin: { width: '50%' },
                  options: [
                    { label: '1/4  (~45 cm)', value: '1/4' },
                    { label: '1/6  (~30 cm)', value: '1/6' },
                    { label: '1/8  (~22 cm)', value: '1/8' },
                    { label: '1/10 (~18 cm)', value: '1/10' },
                    { label: 'Otra', value: 'otra' },
                  ],
                },
                {
                  name: 'alturaCm',
                  type: 'number',
                  min: 1,
                  max: 300,
                  label: 'Altura real (cm)',
                  admin: { width: '50%' },
                },
              ],
            },
            { name: 'descripcion', type: 'richText', label: 'Descripcion' },
          ],
        },
        {
          label: 'Venta',
          fields: [
            {
              name: 'modoVenta',
              type: 'select',
              required: true,
              defaultValue: 'encargo',
              label: 'Como se vende',
              admin: {
                description:
                  'Esto es lo que decide el cartel del catalogo. "En stock" la enseña disponible aunque no cuentes las unidades. Nunca mostramos "agotado": cuando se acabe, pasala a "por encargo".',
              },
              options: [
                { label: 'En stock - compra directa', value: 'stock' },
                { label: 'Por encargo - la hacemos para ti', value: 'encargo' },
                { label: 'Solo a cotizar - sin precio publico', value: 'cotizar' },
              ],
            },
            {
              name: 'precio',
              type: 'number',
              min: 0,
              label: 'Precio (S/)',
              // ponytail: soles enteros, sin centimos. Todos los precios de Monkeds son redondos.
              // Si alguna vez hace falta S/ 249.90, pasar a centimos y dividir solo en la vista.
              admin: {
                description: 'En soles enteros. Vacio = "consultar precio".',
                condition: (data) => data?.modoVenta !== 'cotizar',
              },
            },
            {
              name: 'precioAntes',
              type: 'number',
              min: 0,
              label: 'Precio anterior (S/) — para ofertas',
              admin: {
                description:
                  'Rellénalo solo si está en oferta: la web tacha este precio y calcula el % de descuento.',
                condition: (data) => data?.modoVenta !== 'cotizar',
              },
              validate: (valor: unknown, { siblingData }: { siblingData: unknown }) => {
                const antes = typeof valor === 'number' ? valor : null
                const precio = (siblingData as { precio?: number | null })?.precio
                if (antes && precio && antes <= precio) {
                  return 'El precio anterior tiene que ser mayor que el precio actual.'
                }
                return true
              },
            },
            {
              name: 'stock',
              type: 'number',
              min: 0,
              defaultValue: 1,
              label: 'Unidades en stock',
              admin: {
                condition: (data) => data?.modoVenta === 'stock',
                description:
                  'Solo para saber cuantas quedan. No decide si esta disponible: eso lo dice "Como se vende".',
              },
            },
            {
              type: 'row',
              admin: { condition: (data) => data?.modoVenta === 'encargo' },
              fields: [
                {
                  name: 'plazoSemanas',
                  type: 'number',
                  min: 1,
                  max: 52,
                  defaultValue: 4,
                  label: 'Plazo de produccion (semanas)',
                  admin: {
                    width: '50%',
                    description: 'Cuanto tardas contando desde que el cliente deja el adelanto.',
                  },
                },
                {
                  name: 'fechaEntrega',
                  type: 'date',
                  label: 'O una fecha de entrega concreta',
                  admin: {
                    width: '50%',
                    date: { pickerAppearance: 'dayOnly', displayFormat: 'd MMM yyyy' },
                    description:
                      'Para juntar pedidos y armarlos en tanda: la web dira "Entrega el 15 de diciembre" en vez de las semanas. Cuando la fecha pasa vuelve sola al plazo en semanas, asi que la ficha nunca anuncia una fecha vencida.',
                  },
                },
              ],
            },
            {
              name: 'destacada',
              type: 'checkbox',
              defaultValue: false,
              label: 'Destacar en la portada',
              admin: { position: 'sidebar' },
            },
            {
              name: 'yaVendida',
              type: 'checkbox',
              defaultValue: false,
              label: 'Ya se vendio (queda como portafolio)',
              admin: {
                position: 'sidebar',
                description: 'Se muestra con el sello "Hecho por encargo - pide la tuya".',
              },
            },
          ],
        },
        {
          label: 'Fotos',
          fields: [
            {
              name: 'portada',
              type: 'upload',
              relationTo: 'media',
              required: true,
              label: 'Foto de portada',
            },
            {
              name: 'galeria',
              type: 'array',
              label: 'Galeria',
              labels: { singular: 'Foto', plural: 'Fotos' },
              fields: [{ name: 'imagen', type: 'upload', relationTo: 'media', required: true }],
            },
            {
              name: 'proceso',
              type: 'array',
              label: 'Fotos de proceso',
              admin: {
                description:
                  'Impresa en gris, imprimada, pintada. Es lo que demuestra el acabado y lo que mas vende.',
              },
              fields: [
                { name: 'imagen', type: 'upload', relationTo: 'media', required: true },
                {
                  name: 'etapa',
                  type: 'select',
                  required: true,
                  // Sin tilde a proposito: es el valor del enum en la base, no una etiqueta.
                  defaultValue: 'impresion',
                  label: 'Etapa',
                  options: [
                    { label: 'Modelado 3D', value: 'modelado' },
                    { label: 'Impresión en resina', value: 'impresion' },
                    { label: 'Limpieza y curado', value: 'curado' },
                    { label: 'Imprimado', value: 'imprimado' },
                    { label: 'Pintado', value: 'pintado' },
                    { label: 'Acabado final', value: 'final' },
                  ],
                },
                { name: 'nota', type: 'text', label: 'Nota' },
              ],
            },
          ],
        },
        {
          label: 'SEO',
          fields: [
            { name: 'metaTitulo', type: 'text', label: 'Titulo para Google' },
            {
              name: 'metaDescripcion',
              type: 'textarea',
              maxLength: 160,
              label: 'Descripcion para Google',
            },
          ],
        },
      ],
    },
    slugField('titulo'),
  ],
}
