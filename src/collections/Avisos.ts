import type { CollectionConfig } from 'payload'
import { publico, soloStaff } from '@/access'
import { revalidarSitio } from '@/lib/revalidar'

/**
 * Los carteles que saltan al entrar a la web.
 *
 * Antes era un global: un solo aviso que se sobrescribia. Ahora se guardan
 * todos, asi que el de la feria de noviembre sigue ahi para reutilizarlo el
 * anyo que viene en vez de reescribirlo de memoria.
 *
 * Encendido solo puede haber uno. Lo garantiza un hook, no la buena
 * memoria del admin: marcar uno apaga el resto. Dos carteles compitiendo
 * por la misma pantalla no es una funcion, es un error.
 *
 * Las fechas acotan ademas cuando sale el que esta encendido. Un aviso
 * encendido pero fuera de fecha no sale: sirve para dejarlo preparado antes
 * de una feria y para que se apague solo cuando termine.
 */
export const Avisos: CollectionConfig = {
  /*
   * El slug va en singular a proposito. Esta coleccion sustituye al global
   * que se llamaba igual, y conservar el nombre hace que la tabla `aviso`
   * que ya existe se amplie en vez de borrarse y crearse de cero: el aviso
   * que el admin tuviera escrito sigue ahi, sin migracion de datos que
   * pueda salir mal. Lo que se ve en el panel son las etiquetas de abajo.
   */
  slug: 'aviso',
  labels: { singular: 'Aviso', plural: 'Avisos' },
  admin: {
    useAsTitle: 'titulo',
    defaultColumns: ['titulo', 'tipo', 'activo', 'desde', 'hasta'],
    group: 'Contenido',
    description:
      'El cartel que salta al entrar a la web. Puedes tener los que quieras guardados, pero solo uno encendido: al encender uno se apagan los demas.',
  },
  access: { read: publico, create: soloStaff, update: soloStaff, delete: soloStaff },
  hooks: {
    afterChange: [
      async ({ doc, req, context }) => {
        // Solo uno encendido. El flag de contexto corta la recursion: el
        // update de abajo vuelve a disparar este mismo hook.
        if (doc.activo && !context.apagandoOtros) {
          await req.payload.update({
            collection: 'aviso',
            where: { and: [{ activo: { equals: true } }, { id: { not_equals: doc.id } }] },
            data: { activo: false },
            context: { apagandoOtros: true },
            req,
          })
        }
        void revalidarSitio()
      },
    ],
    afterDelete: [() => void revalidarSitio()],
  },
  fields: [
    {
      name: 'titulo',
      type: 'text',
      required: true,
      label: 'Titulo',
      admin: { description: 'Lo que se lee en grande. Tambien es el nombre en esta lista.' },
    },
    {
      name: 'tipo',
      type: 'select',
      required: true,
      defaultValue: 'descuento',
      label: 'Tipo de aviso',
      options: [
        { label: 'Oferta o descuento', value: 'descuento' },
        { label: 'Informacion', value: 'info' },
        { label: 'Una pieza del catalogo', value: 'pieza' },
      ],
      admin: {
        description:
          'La pieza saca su foto, su precio y un boton a su ficha sin que rellenes nada mas.',
      },
    },
    {
      name: 'pieza',
      type: 'relationship',
      relationTo: 'piezas',
      label: 'Que pieza',
      required: true,
      admin: { condition: (_, hermanos) => hermanos?.tipo === 'pieza' },
    },
    {
      name: 'mensaje',
      type: 'textarea',
      required: true,
      label: 'Mensaje',
      admin: { description: 'Dos o tres lineas. Esto se lee de pie y con prisa.' },
    },
    {
      name: 'codigo',
      type: 'text',
      label: 'Codigo de descuento',
      admin: {
        condition: (_, hermanos) => hermanos?.tipo !== 'pieza',
        description: 'Opcional. Sale en un recuadro con un boton para copiarlo.',
      },
    },
    {
      name: 'etiqueta',
      type: 'text',
      label: 'Etiqueta chica',
      admin: { description: 'Ej. Oferta, Feria, Novedad. Opcional.' },
    },
    {
      name: 'imagen',
      type: 'upload',
      relationTo: 'media',
      label: 'Imagen',
      admin: {
        description:
          'Horizontal, 1200 x 630. Opcional. En un aviso de pieza, vacio = la foto de la pieza.',
      },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'botonTexto',
          type: 'text',
          label: 'Texto del boton',
          admin: { width: '50%', description: 'Vacio = solo cerrar, o "Ver la pieza".' },
        },
        {
          name: 'botonEnlace',
          type: 'text',
          label: 'Enlace del boton',
          admin: { width: '50%', description: 'Ej. /catalogo?filtro=oferta.' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'desde',
          type: 'date',
          label: 'Empieza a salir el',
          admin: {
            width: '50%',
            date: { pickerAppearance: 'dayOnly', displayFormat: 'd MMM yyyy' },
            description: 'Vacio = desde ya.',
          },
        },
        {
          name: 'hasta',
          type: 'date',
          label: 'Deja de salir el',
          admin: {
            width: '50%',
            date: { pickerAppearance: 'dayOnly', displayFormat: 'd MMM yyyy' },
            description: 'Vacio = hasta que lo apagues. Se apaga al acabar ese dia.',
          },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'donde',
          type: 'select',
          required: true,
          defaultValue: 'portada',
          label: 'Donde sale',
          admin: { width: '50%' },
          options: [
            { label: 'Solo en la portada', value: 'portada' },
            { label: 'En todas las paginas', value: 'todas' },
          ],
        },
        {
          name: 'retrasoSeg',
          type: 'number',
          required: true,
          defaultValue: 3,
          min: 0,
          max: 30,
          label: 'Retraso (segundos)',
          admin: {
            width: '50%',
            description: 'Tres segundos dejan leer la portada antes de taparla.',
          },
        },
      ],
    },
    {
      name: 'activo',
      type: 'checkbox',
      defaultValue: false,
      label: 'Encendido',
      admin: {
        position: 'sidebar',
        description: 'Solo uno a la vez: al encender este se apagan los demas.',
      },
    },
  ],
}
