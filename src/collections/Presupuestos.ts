import type { CollectionConfig } from 'payload'
import { soloStaff, soloSuperadmin } from '@/access'
import { costear, tarifasDesdeGlobal, type Tamano } from '@/lib/costeo'

/**
 * Tu calculadora de costes, dentro del panel.
 *
 * Metes gramos, horas y tamaño; sale el desglose completo y el precio.
 * El desglose es tuyo: el cliente recibe un enlace con un PDF que solo
 * lleva el precio y qué incluye.
 *
 * Toda la colección es `soloStaff`, incluida la lectura. El PDF del cliente
 * no pasa por la API: lo sirve una página que busca por token y enseña
 * únicamente los campos que le competen.
 */
export const Presupuestos: CollectionConfig = {
  slug: 'presupuestos',
  labels: { singular: 'Presupuesto', plural: 'Presupuestos' },
  admin: {
    useAsTitle: 'titulo',
    defaultColumns: ['titulo', 'cliente', 'precioFinal', 'estado', 'createdAt'],
    group: 'Ventas',
    description: 'Calcula el coste real de una pieza y genera el PDF para el cliente.',
  },
  access: {
    read: soloStaff,
    create: soloStaff,
    update: soloStaff,
    delete: soloSuperadmin,
  },
  hooks: {
    beforeChange: [
      async ({ data, req }) => {
        // El token del enlace público: se calcula una vez y no cambia, para
        // que un enlace ya enviado siga funcionando aunque edites el
        // presupuesto.
        if (!data.token) data.token = crypto.randomUUID().replace(/-/g, '')

        const costos = await req.payload.findGlobal({ slug: 'costos' })
        const c = costear(
          {
            gramosResina: data.gramosResina ?? 0,
            horasResina: data.horasResina ?? 0,
            gramosFilamento: data.gramosFilamento ?? 0,
            horasFilamento: data.horasFilamento ?? 0,
            horasTrabajo: data.horasTrabajo ?? 0,
            tamano: (data.tamano ?? 'chica') as Tamano,
            cantidad: data.cantidad ?? 1,
          },
          tarifasDesdeGlobal(costos as unknown as Record<string, unknown>),
        )

        // Se guardan calculados y no virtuales a propósito: un presupuesto
        // enviado tiene que seguir diciendo lo mismo dentro de seis meses,
        // aunque para entonces la resina cueste otra cosa.
        data.mezclaResina = c.mezcla.resina
        data.mezclaFilamento = c.mezcla.filamento
        data.desglose = c.lineas.map((l) => ({ concepto: l.concepto, monto: l.monto }))
        data.subtotal = c.subtotal
        data.utilidad = c.utilidad
        data.valorNeto = c.valorNeto
        data.igv = c.igv
        data.renta = c.renta
        data.precioCalculado = c.precioFinal
        data.precioUnitario = c.precioUnitario

        // El precio que se cobra: el calculado, salvo que lo pises a mano.
        data.precioFinal = data.precioManual || c.precioFinal

        return data
      },
    ],
  },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'titulo',
          type: 'text',
          required: true,
          label: 'Qué es',
          admin: { width: '70%', placeholder: 'Dr. Doom escala 1/6 con base de ruinas' },
        },
        {
          name: 'estado',
          type: 'select',
          required: true,
          defaultValue: 'borrador',
          admin: { width: '30%' },
          options: [
            { label: 'Borrador', value: 'borrador' },
            { label: 'Enviado', value: 'enviado' },
            { label: 'Aceptado', value: 'aceptado' },
            { label: 'Rechazado', value: 'rechazado' },
          ],
        },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'cliente', type: 'text', label: 'Cliente', admin: { width: '50%' } },
        {
          name: 'clienteWhatsapp',
          type: 'text',
          label: 'WhatsApp del cliente',
          admin: { width: '50%' },
        },
      ],
    },
    {
      name: 'cotizacion',
      type: 'relationship',
      relationTo: 'cotizaciones',
      label: 'Viene de esta solicitud',
      admin: { description: 'Opcional. Enlaza con lo que pidió por la web.' },
    },

    // ── Lo que mides tú ────────────────────────────────────────────────
    {
      type: 'collapsible',
      label: 'Medidas del proyecto',
      admin: { initCollapsed: false },
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'tamano',
              type: 'select',
              required: true,
              defaultValue: 'chica',
              label: 'Tamaño',
              admin: { width: '50%', description: 'Decide pinturas y empaque.' },
              options: [
                { label: 'Chica', value: 'chica' },
                { label: 'Mediana', value: 'mediana' },
                { label: 'Grande', value: 'grande' },
              ],
            },
            {
              name: 'cantidad',
              type: 'number',
              required: true,
              defaultValue: 1,
              min: 1,
              label: 'Cuántas iguales',
              admin: { width: '50%', description: 'Los insumos fijos no se multiplican.' },
            },
          ],
        },
        {
          type: 'row',
          fields: [
            {
              name: 'gramosResina',
              type: 'number',
              defaultValue: 0,
              label: 'Resina (g)',
              admin: { width: '50%', description: 'El peso que te da el slicer, con soportes.' },
            },
            {
              name: 'horasResina',
              type: 'number',
              defaultValue: 0,
              label: 'Horas de máquina de resina',
              admin: { width: '50%' },
            },
          ],
        },
        {
          type: 'row',
          fields: [
            {
              name: 'gramosFilamento',
              type: 'number',
              defaultValue: 0,
              label: 'Filamento (g)',
              admin: { width: '50%' },
            },
            {
              name: 'horasFilamento',
              type: 'number',
              defaultValue: 0,
              label: 'Horas de máquina FDM',
              admin: { width: '50%' },
            },
          ],
        },
        {
          name: 'horasTrabajo',
          type: 'number',
          defaultValue: 0,
          label: 'Horas de trabajo humano',
          admin: { description: 'Todo: preparación, limpieza, lijado, pintado, empaque.' },
        },
      ],
    },

    // ── Lo que sale ────────────────────────────────────────────────────
    {
      type: 'collapsible',
      label: 'Desglose (solo tú lo ves)',
      admin: { initCollapsed: false },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'mezclaResina', type: 'number', label: '% resina', admin: { width: '50%', readOnly: true } },
            { name: 'mezclaFilamento', type: 'number', label: '% filamento', admin: { width: '50%', readOnly: true } },
          ],
        },
        {
          name: 'desglose',
          type: 'array',
          label: 'Costes',
          admin: { readOnly: true },
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'concepto', type: 'text', admin: { width: '70%' } },
                { name: 'monto', type: 'number', admin: { width: '30%' } },
              ],
            },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'subtotal', type: 'number', label: 'Coste de producción (S/)', admin: { width: '33%', readOnly: true } },
            { name: 'utilidad', type: 'number', label: 'Utilidad (S/)', admin: { width: '33%', readOnly: true } },
            { name: 'valorNeto', type: 'number', label: 'Valor neto (S/)', admin: { width: '34%', readOnly: true } },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'igv', type: 'number', label: 'IGV (S/)', admin: { width: '33%', readOnly: true } },
            { name: 'renta', type: 'number', label: 'Renta RER (S/)', admin: { width: '33%', readOnly: true } },
            { name: 'precioCalculado', type: 'number', label: 'Precio calculado (S/)', admin: { width: '34%', readOnly: true } },
          ],
        },
        {
          type: 'row',
          fields: [
            {
              name: 'precioManual',
              type: 'number',
              label: 'Precio a cobrar, si lo cambias (S/)',
              admin: {
                width: '50%',
                description: 'Déjalo vacío para usar el calculado. Útil para redondear.',
              },
            },
            {
              name: 'precioUnitario',
              type: 'number',
              label: 'Por unidad (S/)',
              admin: { width: '50%', readOnly: true },
            },
          ],
        },
        {
          name: 'precioFinal',
          type: 'number',
          label: 'PRECIO FINAL (S/)',
          admin: { readOnly: true, description: 'Es el que sale en el PDF del cliente.' },
        },
      ],
    },

    // ── Lo que ve el cliente ───────────────────────────────────────────
    {
      type: 'collapsible',
      label: 'Lo que ve el cliente',
      admin: { initCollapsed: false },
      fields: [
        {
          name: 'descripcion',
          type: 'textarea',
          label: 'Descripción para el cliente',
          admin: {
            description: 'Lo que va bajo el título en el PDF. Sin hablar de costes ni de horas.',
          },
        },
        {
          name: 'semanas',
          type: 'number',
          defaultValue: 4,
          label: 'Plazo de entrega (semanas)',
        },
        {
          name: 'incluye',
          type: 'array',
          label: 'Qué incluye',
          admin: { description: 'Vacío = se usa la lista por defecto de Costos de producción.' },
          fields: [{ name: 'punto', type: 'text', required: true }],
        },
        {
          name: 'imagen',
          type: 'upload',
          relationTo: 'media',
          label: 'Imagen de referencia',
          admin: { description: 'Sale arriba en el PDF. Una render, un boceto o una foto similar.' },
        },
        {
          name: 'token',
          type: 'text',
          label: 'Enlace del cliente',
          admin: {
            readOnly: true,
            description: 'Se genera solo al guardar. El PDF está en /presupuesto/<este token>.',
          },
        },
      ],
    },
  ],
}
