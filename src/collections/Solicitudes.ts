import type { CollectionConfig } from 'payload'
import { soloStaff, soloSuperadmin } from '@/access'
import { dia, rotulo, soles } from '@/lib/etiqueta'
import { avisarCotizacion } from '@/lib/aviso-correo'

/**
 * Lo que la gente pide desde la web.
 *
 * Antes se llamaba "cotizacion" y se confundia con la cotizacion de
 * verdad, la que se manda firmada con un precio. Esto no es eso: es una
 * peticion con un numero orientativo que sale de la calculadora publica,
 * que no ha visto la pieza ni sabe lo que cuesta de verdad.
 *
 * El slug cambio a `solicitudes` pero la tabla sigue llamandose
 * `cotizaciones` (dbName): renombrar la tabla no aportaba nada y obligaba
 * a mover los datos de sitio.
 */
export const Solicitudes: CollectionConfig = {
  slug: 'solicitudes',
  dbName: 'cotizaciones',
  labels: { singular: 'Solicitud', plural: 'Solicitudes' },
  admin: {
    useAsTitle: 'etiqueta',
    defaultColumns: ['contactoNombre', 'servicio', 'estado', 'createdAt'],
    group: 'Ventas',
    description:
      'Lo que te pide la gente desde la web. El precio que vieron es orientativo: lo saca una calculadora que no ha visto la pieza. Para responder en serio, haz un Presupuesto y de ahi una Cotizacion.',
  },
  access: {
    // Nada de create publico: el formulario pasa por /api/cotizar, que valida
    // Turnstile + honeypot antes de escribir. Es la raiz del problema de bots.
    read: soloStaff,
    create: soloStaff,
    update: soloStaff,
    delete: soloSuperadmin,
  },
  hooks: {
    beforeChange: [
      ({ data }) => {
        const rango =
          data.estimadoDesde && data.estimadoHasta
            ? `${soles(data.estimadoDesde)}-${soles(data.estimadoHasta)}`
            : null
        // La fecha va siempre: con tres "Edgar Medina" en la lista es lo
        // unico que los separa cuando no hay monto.
        data.etiqueta = rotulo(data.contactoNombre, rango, data.servicio, dia(data.createdAt))
        return data
      },
    ],
    // Avisar por correo de las que entran por la web. Las que creamos
    // nosotros desde el panel no hace falta: ya las estamos viendo.
    afterChange: [
      ({ doc, operation, req }) => {
        if (operation === 'create' && !req.user) void avisarCotizacion(req.payload, doc)
      },
    ],
  },
  fields: [
    {
      // Que salio de esta peticion. Un `join` es virtual: no toca la base,
      // solo pregunta quien apunta aqui.
      name: 'presupuestos',
      type: 'join',
      collection: 'presupuestos',
      on: 'cotizacion',
      label: 'Presupuestos hechos para esto',
      admin: { position: 'sidebar' },
    },
    {
      name: 'siguientePaso',
      type: 'ui',
      admin: {
        position: 'sidebar',
        components: { Field: '@/components/admin/SiguientePaso#PasoAPresupuesto' },
      },
    },
    {
      // Lo que se lee en los desplegables. Lo arma el hook de abajo.
      name: 'etiqueta',
      type: 'text',
      admin: { hidden: true },
    },
    {
      name: 'estado',
      type: 'select',
      required: true,
      defaultValue: 'nueva',
      label: 'Estado',
      admin: { position: 'sidebar' },
      options: [
        { label: 'Nueva', value: 'nueva' },
        { label: 'Respondida', value: 'respondida' },
        { label: 'Convertida en pedido', value: 'convertida' },
        { label: 'Descartada', value: 'descartada' },
      ],
    },
    {
      name: 'servicio',
      type: 'select',
      required: true,
      label: 'Servicio pedido',
      options: [
        { label: 'Figura de colección (proceso completo)', value: 'figura' },
        { label: 'Servicio de impresión 3D', value: 'impresion' },
        { label: 'Pintado profesional', value: 'pintado' },
        { label: 'Modelado / diseno 3D', value: 'modelado' },
        { label: 'Clases y mentoria', value: 'clase' },
        { label: 'Pieza del catalogo', value: 'catalogo' },
      ],
    },
    {
      name: 'pieza',
      type: 'relationship',
      relationTo: 'piezas',
      label: 'Pieza de referencia',
      admin: { condition: (data) => data?.servicio === 'catalogo' },
    },
    { name: 'contactoNombre', type: 'text', required: true, label: 'Nombre' },
    {
      type: 'row',
      fields: [
        {
          name: 'contactoWhatsapp',
          type: 'text',
          required: true,
          label: 'WhatsApp',
          admin: { width: '50%' },
        },
        { name: 'contactoEmail', type: 'email', label: 'Email', admin: { width: '50%' } },
      ],
    },
    { name: 'mensaje', type: 'textarea', label: 'Que necesita' },
    {
      type: 'row',
      fields: [
        {
          name: 'escala',
          type: 'select',
          label: 'Escala deseada',
          admin: { width: '50%' },
          options: [
            { label: '1/4  (~45 cm)', value: '1/4' },
            { label: '1/6  (~30 cm)', value: '1/6' },
            { label: '1/8  (~22 cm)', value: '1/8' },
            { label: '1/10 (~18 cm)', value: '1/10' },
            { label: 'No lo se', value: 'indeciso' },
          ],
        },
        {
          name: 'presupuesto',
          type: 'number',
          label: 'Presupuesto que tiene (S/)',
          admin: { width: '50%' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'estimadoDesde',
          type: 'number',
          label: 'Le ofrecimos desde (S/)',
          admin: {
            width: '50%',
            readOnly: true,
            description:
              'El rango que la calculadora de la web le enseño antes de escribirte. Es lo que el cliente tiene en la cabeza: tu presupuesto deberia caer cerca, ni bastante menos ni bastante mas.',
          },
        },
        {
          name: 'estimadoHasta',
          type: 'number',
          label: 'hasta (S/)',
          admin: { width: '50%', readOnly: true },
        },
      ],
    },
    {
      name: 'referencias',
      type: 'array',
      label: 'Imagenes de referencia',
      fields: [{ name: 'imagen', type: 'upload', relationTo: 'media', required: true }],
    },
    {
      type: 'group',
      name: 'estimado',
      label: 'Estimado automatico del STL',
      admin: {
        description:
          'Lo calcula el navegador del cliente al soltar su archivo. No subimos el STL al servidor.',
      },
      fields: [
        { name: 'archivoNombre', type: 'text', label: 'Nombre del archivo' },
        {
          type: 'row',
          fields: [
            { name: 'volumenCm3', type: 'number', label: 'Volumen (cm3)', admin: { width: '33%' } },
            { name: 'alturaCm', type: 'number', label: 'Altura (cm)', admin: { width: '33%' } },
            {
              name: 'precioEstimado',
              type: 'number',
              label: 'Estimado (S/)',
              admin: { width: '34%' },
            },
          ],
        },
      ],
    },
    {
      name: 'notasInternas',
      type: 'textarea',
      label: 'Notas internas',
      admin: { description: 'El cliente nunca ve esto.' },
    },
  ],
}
