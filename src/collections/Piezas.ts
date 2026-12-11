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
    /*
     * Al borrar la pieza se va su lista de espera.
     *
     * No es limpieza opcional: la clave ajena de `interesados.pieza` es
     * ON DELETE set null sobre una columna NOT NULL -- es lo que genera
     * Payload para una relacion obligatoria, y pasa igual en `licencias` --
     * asi que sin esto Postgres rechaza el borrado y la pieza no se puede
     * eliminar mientras alguien la espere.
     *
     * Y tiene sentido aparte de lo tecnico: una lista de espera de una
     * pieza que ya no existe no sirve para nada.
     */
    beforeDelete: [
      async ({ id, req }) => {
        await req.payload.delete({
          collection: 'interesados',
          where: { pieza: { equals: id } },
          overrideAccess: true,
          req,
        })
      },
    ],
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
              /*
               * La tirada numerada.
               *
               * Es lo que rompe el techo del taller. Hoy un personaje es una
               * venta: se prepara el modelo, se imprime, se pinta y se cobra
               * una vez, asi que el trabajo caro -- preparar el modelo -- lo
               * paga un solo cliente. En tirada se prepara una vez y se cobra
               * ocho, y lo que se repite por unidad es pintar, que es lo
               * unico que no se puede delegar a la impresora.
               *
               * Numeradas porque es lo que el coleccionista compra: "3 de 8"
               * vale mas que "una mas", y la lista de espera de la ficha es
               * la que dice cuando hay gente suficiente para abrirla.
               */
              name: 'edicion',
              type: 'checkbox',
              defaultValue: false,
              label: 'Edicion numerada',
              admin: {
                description:
                  'Una tanda corta y contada. La ficha dira "Edicion de 8, quedan 3" en vez de solo el precio.',
              },
            },
            {
              name: 'edicionTotal',
              type: 'number',
              min: 1,
              max: 999,
              label: 'Cuantas en la tirada',
              admin: {
                condition: (data) => data?.edicion === true,
                description:
                  'Las que vas a hacer en total. Las que quedan salen de "Unidades en stock".',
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
    {
      // Quien pidio aviso por esta pieza. Un `join` es virtual: no toca la
      // base, solo pregunta quien apunta aqui.
      name: 'interesados',
      type: 'join',
      collection: 'interesados',
      on: 'pieza',
      label: 'Lista de espera',
      admin: {
        position: 'sidebar',
        // No se crean a mano: entran por la accion publica de la ficha.
        allowCreate: false,
      },
    },
    {
      /*
       * El enlace con la campaña dentro, para pegarlo en la publicacion.
       *
       * Va aqui y no en una pantalla aparte porque es donde se esta cuando
       * se va a publicar una pieza: se sube la foto, se copia el enlace y se
       * pega. Una herramienta a tres clics de distancia no se usa.
       */
      name: 'enlaceCampana',
      type: 'ui',
      admin: {
        position: 'sidebar',
        components: { Field: '@/components/admin/EnlaceCampana#EnlaceCampana' },
      },
    },
  ],
}
