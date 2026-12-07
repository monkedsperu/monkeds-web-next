import type { CollectionConfig } from 'payload'
import { soloStaff, soloSuperadmin } from '@/access'
import { nuevoCodigo } from '@/lib/codigo'
import { dia, rotulo } from '@/lib/etiqueta'
import { entregaEstimada, fechaDelAdelanto } from '@/lib/entrega-pedido'

export const ESTADOS_PEDIDO = [
  { label: '1. Cotizado', value: 'cotizado' },
  { label: '2. Esperando adelanto', value: 'adelanto_pendiente' },
  { label: '3. En modelado', value: 'modelado' },
  { label: '4. En impresión', value: 'impresion' },
  { label: '5. Imprimado', value: 'imprimado' },
  { label: '6. En pintado', value: 'pintado' },
  { label: '7. Listo - esperando saldo', value: 'listo' },
  { label: '8. Enviado', value: 'enviado' },
  { label: '9. Entregado', value: 'entregado' },
  { label: 'Cancelado', value: 'cancelado' },
] as const

/**
 * Las etapas que ve el cliente en su enlace de seguimiento.
 *
 * "Cotizado" y "Cancelado" quedan fuera: la primera pasa antes de que haya
 * pedido y la segunda no es un paso de la linea, es su final.
 */
export const ETAPAS_SEGUIMIENTO = ESTADOS_PEDIDO.filter(
  (e) => e.value !== 'cotizado' && e.value !== 'cancelado',
)

export const Pedidos: CollectionConfig = {
  slug: 'pedidos',
  labels: { singular: 'Pedido', plural: 'Pedidos' },
  admin: {
    // `codigo` es virtual (se arma con el id), y Payload no acepta virtuales como titulo.
    useAsTitle: 'etiqueta',
    defaultColumns: ['codigo', 'clienteNombre', 'estado', 'total', 'createdAt'],
    group: 'Ventas',
    description:
      'Cada pedido tiene un link de seguimiento con token que le mandas al cliente por WhatsApp.',
  },
  access: {
    // Sin acceso publico: el checkout crea el pedido desde el servidor y el
    // seguimiento se sirve por token en /api/seguimiento. Asi la API queda cerrada a bots.
    read: soloStaff,
    create: soloStaff,
    update: soloStaff,
    delete: soloSuperadmin,
  },
  hooks: {
    /*
     * Abrir el pedido es la prueba de que la acepto.
     *
     * Sin esto la cotizacion se quedaba en "Borrador" para siempre y la
     * lista mentia: no habia forma de ver cuales siguen esperando
     * respuesta y cuales ya se convirtieron en trabajo.
     */
    afterChange: [
      async ({ doc, operation, req, context }) => {
        if (operation !== 'create' || !doc.cotizacion || context.cadena) return
        const id = typeof doc.cotizacion === 'object' ? doc.cotizacion.id : doc.cotizacion
        await req.payload
          .update({
            collection: 'cotizaciones',
            id,
            data: { estado: 'aceptada' },
            context: { cadena: true },
            req,
          })
          .catch(() => {})
      },
    ],
    /*
     * Rellenar el pedido desde su cotizacion.
     *
     * Va en beforeValidate y no en beforeChange porque los campos
     * obligatorios se validan entre uno y otro: si se rellenaran despues,
     * guardar un pedido vacio con solo la cotizacion enlazada fallaria la
     * validacion antes de llegar a rellenarse.
     *
     * Solo toca lo que este vacio. Corregir el nombre a mano y que el
     * siguiente guardado lo pisara seria peor que no rellenar nada.
     */
    beforeValidate: [
      async ({ data, req, operation }) => {
        if (!data?.cotizacion) return data
        const id =
          typeof data.cotizacion === 'object'
            ? (data.cotizacion as { id: number }).id
            : data.cotizacion

        const p = await req.payload
          .findByID({ collection: 'cotizaciones', id, depth: 0, req })
          .catch(() => null)
        if (!p) return data

        if (!data.semanas && p.semanas) data.semanas = p.semanas
        if (!data.clienteNombre && p.cliente) data.clienteNombre = p.cliente
        if (!data.clienteWhatsapp && p.clienteWhatsapp) data.clienteWhatsapp = p.clienteWhatsapp

        if (!data.items?.length && p.titulo) {
          data.items = [
            {
              descripcion: p.titulo,
              cantidad: p.cantidad ?? 1,
              precioUnit: p.precioUnitario ?? p.total ?? 0,
            },
          ]
        }

        // El envio de la cotizacion ya esta dentro de su precio, asi que
        // aqui solo se traduce a como se entrega. costoEnvio se queda en
        // cero: sumarlo otra vez seria cobrarlo dos veces.
        //
        // Solo al crear. Este campo nunca llega vacio (trae su valor por
        // defecto), asi que no hay forma de distinguir "sin tocar" de
        // "elegido a mano": al editar manda siempre lo que diga el panel.
        if (operation === 'create') {
          data.entrega = p.envio === 'recojo' ? 'recojo' : 'olva'
        }

        return data
      },
    ],
    beforeChange: [
      ({ data, originalDoc }) => {
        /*
         * Se calcula sobre el documento entero, no sobre `data`.
         *
         * Payload solo manda a este hook los campos que llegaron en la
         * peticion. Cambiar el estado desde la lista del panel, sin tocar
         * los items, dejaba `data.items` vacio: el subtotal salia cero y
         * con el el total, el adelanto y el saldo. Fusionar con
         * originalDoc conserva lo que no vino.
         */
        const d = { ...(originalDoc ?? {}), ...data } as typeof data

        if (!d.token) data.token = nuevoCodigo()
        const id = (originalDoc as { id?: number } | undefined)?.id

        const items = (d.items ?? []) as { cantidad?: number; precioUnit?: number }[]
        const subtotal = items.reduce(
          (suma, it) => suma + (it.cantidad ?? 1) * (it.precioUnit ?? 0),
          0,
        )
        data.subtotal = subtotal
        data.total = subtotal + (d.costoEnvio ?? 0)
        data.adelantoMonto = Math.round((data.total * (d.adelantoPct ?? 50)) / 100)
        data.saldo = data.total - data.adelantoMonto
        // El codigo MK- necesita el id, que al crear todavia no existe:
        // la primera vez sale sin el y en el guardado siguiente ya entra.
        /*
         * La fecha de entrega se fija cuando entra el adelanto, no antes.
         * Lo prometido es "tantas semanas desde el adelanto": si el pedido
         * lleva dos semanas esperando el pago, la fecha se mueve con el.
         *
         * Solo si esta vacia, asi que cambiarla a mano la deja quieta.
         */
        if (!d.fechaEntrega) {
          const fecha = entregaEstimada(d.semanas ?? 0, fechaDelAdelanto(d.pagos))
          if (fecha) data.fechaEntrega = fecha.toISOString()
        }

        const codigo = id ? `MK-${String(id).padStart(4, '0')}` : null
        data.etiqueta =
          'Pedido - ' + rotulo(codigo, d.clienteNombre, data.total, dia(d.createdAt))
        return data
      },
    ],
  },
  fields: [
    {
      // Invisible: rellena los campos de abajo en cuanto eliges el
      // origen, para no mirar un formulario en blanco.
      name: 'copiarAlElegir',
      type: 'ui',
      admin: { components: { Field: '@/components/admin/Copiar#CopiarDeLaCotizacion' } },
    },
    {
      // Lo que se lee en los desplegables. Lo arma el hook de arriba.
      name: 'etiqueta',
      type: 'text',
      admin: { hidden: true },
    },
    {
      name: 'codigo',
      type: 'text',
      virtual: true,
      label: 'Codigo',
      admin: { readOnly: true, position: 'sidebar' },
      hooks: {
        afterRead: [({ data }) => (data?.id ? `MK-${String(data.id).padStart(4, '0')}` : '')],
      },
    },
    {
      name: 'estado',
      type: 'select',
      required: true,
      defaultValue: 'cotizado',
      label: 'Estado',
      options: [...ESTADOS_PEDIDO],
      admin: { position: 'sidebar' },
    },
    {
      name: 'token',
      type: 'text',
      unique: true,
      index: true,
      label: 'Enlace de seguimiento',
      admin: {
        position: 'sidebar',
        readOnly: true,
        components: { Field: '@/components/admin/EnlacePedido#EnlacePedido' },
      },
    },
    {
      name: 'cotizacion',
      type: 'relationship',
      relationTo: 'cotizaciones',
      label: 'Cotizacion de origen',
      admin: {
        description:
          'Empieza por aqui. Al guardar, el pedido se rellena solo con el cliente, la pieza y el precio de la cotizacion que el cliente acepto: no hay que escribirlo dos veces. Lo de abajo solo hace falta en un pedido que no venga de ninguna cotizacion.',
      },
    },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Cliente',
          fields: [
            {
              name: 'clienteNombre',
              type: 'text',
              label: 'Nombre',
              admin: { description: 'Con una cotizacion enlazada se rellena solo al guardar.' },
              validate: (valor: unknown, { data }: { data: { cotizacion?: unknown } }) => {
                if (typeof valor === 'string' && valor.trim()) return true
                if (data?.cotizacion) return true
                return 'Pon el nombre, o enlaza arriba la cotizacion de la que sale el pedido.'
              },
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'clienteWhatsapp',
                  type: 'text',
                  label: 'WhatsApp',
                  admin: { width: '50%', description: 'Ej. 51987654321. Sale de la cotizacion.' },
                  validate: (valor: unknown, { data }: { data: { cotizacion?: unknown } }) => {
                    if (typeof valor === 'string' && valor.trim()) return true
                    if (data?.cotizacion) return true
                    return 'Hace falta para mandarle el enlace de seguimiento.'
                  },
                },
                {
                  name: 'clienteEmail',
                  type: 'email',
                  label: 'Email',
                  admin: { width: '50%' },
                },
              ],
            },
            {
              name: 'comprobante',
              type: 'select',
              required: true,
              defaultValue: 'boleta',
              label: 'Comprobante a emitir',
              options: [
                { label: 'Boleta (DNI)', value: 'boleta' },
                { label: 'Factura (RUC)', value: 'factura' },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'docNumero',
                  type: 'text',
                  label: 'DNI / RUC',
                  admin: { width: '50%' },
                  validate: (valor: unknown, { siblingData }: { siblingData: unknown }) => {
                    const tipo = (siblingData as { comprobante?: string })?.comprobante
                    const v = typeof valor === 'string' ? valor.trim() : ''
                    if (!v) return true
                    if (tipo === 'factura' && !/^\d{11}$/.test(v)) return 'El RUC debe tener 11 digitos.'
                    if (tipo === 'boleta' && !/^\d{8}$/.test(v)) return 'El DNI debe tener 8 digitos.'
                    return true
                  },
                },
                {
                  name: 'razonSocial',
                  type: 'text',
                  label: 'Razon social',
                  admin: { width: '50%', condition: (data) => data?.comprobante === 'factura' },
                },
              ],
            },
          ],
        },
        {
          label: 'Pedido',
          fields: [
            {
              name: 'items',
              type: 'array',
              label: 'Lineas del pedido',
              validate: (valor: unknown, { data }: { data: { cotizacion?: unknown } }) => {
                if (Array.isArray(valor) && valor.length > 0) return true
                if (data?.cotizacion) return true
                return 'Agrega al menos una linea, o enlaza la cotizacion de la que sale.'
              },
              admin: {
                description: 'Con una cotizacion enlazada sale una linea con su pieza y su precio.',
              },
              fields: [
                {
                  name: 'pieza',
                  type: 'relationship',
                  relationTo: 'piezas',
                  label: 'Pieza del catalogo',
                  admin: { description: 'Opcional: dejalo vacio si es un encargo a medida.' },
                },
                { name: 'descripcion', type: 'text', required: true, label: 'Descripcion' },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'cantidad',
                      type: 'number',
                      required: true,
                      defaultValue: 1,
                      min: 1,
                      admin: { width: '50%' },
                    },
                    {
                      name: 'precioUnit',
                      type: 'number',
                      required: true,
                      min: 0,
                      label: 'Precio unitario (S/)',
                      admin: { width: '50%' },
                    },
                  ],
                },
              ],
            },
            {
              name: 'entrega',
              type: 'select',
              required: true,
              defaultValue: 'olva',
              label: 'Entrega',
              options: [
                { label: 'Olva Courier', value: 'olva' },
                { label: 'Recojo en taller', value: 'recojo' },
                { label: 'Entrega en feria / punto acordado', value: 'feria' },
                { label: 'Shalom', value: 'shalom' },
              ],
            },
            {
              name: 'direccion',
              type: 'textarea',
              label: 'Direccion o agencia',
              admin: { condition: (data) => data?.entrega === 'olva' || data?.entrega === 'shalom' },
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'semanas',
                  type: 'number',
                  min: 1,
                  max: 52,
                  label: 'Plazo prometido (semanas)',
                  admin: { width: '50%', description: 'Sale de la cotizacion.' },
                },
                {
                  name: 'fechaEntrega',
                  type: 'date',
                  label: 'Entrega estimada',
                  admin: {
                    width: '50%',
                    date: { pickerAppearance: 'dayOnly', displayFormat: 'd MMM yyyy' },
                    description:
                      'Se calcula sola al apuntar el adelanto, sumando el plazo. Puedes cambiarla: si la tocas, deja de calcularse.',
                  },
                },
              ],
            },
            {
              name: 'tracking',
              type: 'text',
              label: 'Numero de tracking',
              admin: { condition: (data) => data?.entrega === 'olva' || data?.entrega === 'shalom' },
            },
            { name: 'notaCliente', type: 'textarea', label: 'Nota del cliente' },
          ],
        },
        {
          label: 'Dinero',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'costoEnvio',
                  type: 'number',
                  defaultValue: 0,
                  min: 0,
                  label: 'Costo de envio (S/)',
                  admin: {
                    width: '50%',
                    /*
                     * Oculto cuando el pedido viene de una cotizacion: su
                     * envio ya esta dentro del precio que el cliente
                     * acepto. Tenerlo a la vista era invitar a cobrarlo
                     * dos veces, que es exactamente lo que el codigo se
                     * cuida de no hacer.
                     */
                    condition: (data) => !data?.cotizacion,
                    description: 'Solo para un pedido que no venga de una cotizacion.',
                  },
                },
                {
                  name: 'adelantoPct',
                  type: 'select',
                  defaultValue: '50',
                  label: 'Adelanto',
                  admin: { width: '50%' },
                  options: [
                    { label: '30% (piezas sobre S/ 1000)', value: '30' },
                    { label: '50% (estandar)', value: '50' },
                    { label: '100% (pago completo)', value: '100' },
                  ],
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'subtotal',
                  type: 'number',
                  label: 'Subtotal (S/)',
                  admin: { width: '33%', readOnly: true },
                },
                {
                  name: 'total',
                  type: 'number',
                  label: 'Total (S/)',
                  admin: { width: '33%', readOnly: true },
                },
                {
                  name: 'adelantoMonto',
                  type: 'number',
                  label: 'Adelanto (S/)',
                  admin: { width: '34%', readOnly: true },
                },
              ],
            },
            {
              name: 'saldo',
              type: 'number',
              label: 'Saldo pendiente (S/)',
              admin: { readOnly: true },
            },
            {
              name: 'pagos',
              type: 'array',
              label: 'Pagos recibidos',
              admin: { description: 'Lo marcas tu cuando entra el Yape o la transferencia.' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'concepto',
                      type: 'select',
                      required: true,
                      defaultValue: 'adelanto',
                      admin: { width: '50%' },
                      options: [
                        { label: 'Adelanto', value: 'adelanto' },
                        { label: 'Saldo', value: 'saldo' },
                        { label: 'Pago completo', value: 'completo' },
                      ],
                    },
                    {
                      name: 'metodo',
                      type: 'select',
                      required: true,
                      defaultValue: 'yape',
                      admin: { width: '50%' },
                      options: [
                        { label: 'Yape', value: 'yape' },
                        { label: 'Transferencia / interbancaria', value: 'transferencia' },
                        { label: 'Efectivo', value: 'efectivo' },
                      ],
                    },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'monto',
                      type: 'number',
                      required: true,
                      min: 0,
                      label: 'Monto (S/)',
                      admin: { width: '50%' },
                    },
                    {
                      name: 'fecha',
                      type: 'date',
                      required: true,
                      label: 'Fecha',
                      admin: { width: '50%' },
                    },
                  ],
                },
                { name: 'voucher', type: 'upload', relationTo: 'media', label: 'Voucher' },
              ],
            },
            {
              name: 'comprobanteEmitido',
              type: 'checkbox',
              defaultValue: false,
              label: 'Boleta/factura ya emitida en SUNAT',
            },
          ],
        },
        {
          label: 'Seguimiento',
          description:
            'Cada foto que subas aqui la ve el cliente en su link. Sube desde el celular mientras trabajas.',
          fields: [
            {
              name: 'etapas',
              type: 'select',
              hasMany: true,
              label: 'Etapas de este pedido',
              defaultValue: ETAPAS_SEGUIMIENTO.map((e) => e.value),
              options: [...ETAPAS_SEGUIMIENTO],
              admin: {
                description:
                  'Quita las que no apliquen. Una pieza impresa de un STL que ya existia no pasa por modelado, y marcarsela al cliente como hecha es mentirle.',
              },
            },
            {
              name: 'avances',
              type: 'array',
              label: 'Avances',
              fields: [
                { name: 'foto', type: 'upload', relationTo: 'media', label: 'Foto' },
                {
                  name: 'etapa',
                  type: 'select',
                  required: true,
                  label: 'Etapa',
                  options: [...ETAPAS_SEGUIMIENTO],
                },
                { name: 'nota', type: 'text', label: 'Nota para el cliente' },
                {
                  name: 'fecha',
                  type: 'date',
                  required: true,
                  defaultValue: () => new Date().toISOString(),
                  label: 'Fecha',
                },
              ],
            },
          ],
        },
        {
          label: 'Interno',
          fields: [
            {
              name: 'notasInternas',
              type: 'textarea',
              label: 'Notas internas',
              admin: { description: 'El cliente nunca ve esto.' },
            },
          ],
        },
      ],
    },
  ],
}
