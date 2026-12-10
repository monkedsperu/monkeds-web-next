import type { CollectionConfig } from 'payload'
import { soloStaff, soloSuperadmin } from '@/access'
import { dia, rotulo } from '@/lib/etiqueta'
import { nuevoCodigo } from '@/lib/codigo'
import { MOTIVOS } from '@/lib/embudo'

/**
 * La cotizacion: el documento que se le manda al cliente.
 *
 * Es el unico papel con peso de los tres. La solicitud es lo que pidio por
 * la web, con un numero orientativo que saca una calculadora que no ha
 * visto la pieza. El presupuesto es el borrador interno donde se calcula
 * el coste de verdad, y no sale del taller. Esto es lo que se envia, lo
 * que el cliente acepta y de lo que nace el pedido.
 *
 * Nace de un presupuesto y se queda con una copia de sus datos. Copia y no
 * referencia: una cotizacion enviada tiene que seguir diciendo lo mismo
 * dentro de seis meses, aunque el presupuesto se haya recalculado veinte
 * veces desde entonces.
 */
export const Cotizaciones: CollectionConfig = {
  slug: 'cotizaciones',
  /*
   * La tabla no se llama como el slug porque el nombre `cotizaciones` ya
   * lo ocupa la tabla de las solicitudes, que se llamaba asi cuando
   * ambas cosas tenian el mismo nombre. Renombrar aquella significaba
   * mover sus datos de sitio sin ganar nada: en el codigo y en las URLs
   * manda el slug, y ahi cada cosa se llama como se llama.
   */
  dbName: 'cotizaciones_oficiales',
  labels: { singular: 'Cotizacion', plural: 'Cotizaciones' },
  admin: {
    useAsTitle: 'etiqueta',
    defaultColumns: ['titulo', 'cliente', 'total', 'estado', 'updatedAt'],
    group: 'Ventas',
    description:
      'Lo que se le manda al cliente. Sale de un presupuesto y copia sus datos, asi que enviada ya no cambia aunque recalcules el presupuesto.',
  },
  access: {
    read: soloStaff,
    create: soloStaff,
    update: soloStaff,
    delete: soloSuperadmin,
  },
  hooks: {
    /*
     * Cotizar es responder: la peticion de la web deja de estar "Nueva".
     *
     * Es lo que separa las que siguen esperando de las que ya atendiste,
     * y es justo lo que se olvida marcar a mano.
     */
    afterChange: [
      async ({ doc, operation, req, context }) => {
        if (operation !== 'create' || !doc.solicitud || context.cadena) return
        const id = typeof doc.solicitud === 'object' ? doc.solicitud.id : doc.solicitud
        await req.payload
          .update({
            collection: 'solicitudes',
            id,
            data: { estado: 'respondida' },
            context: { cadena: true },
            req,
          })
          .catch(() => {})
      },
    ],
    /*
     * Copiar del presupuesto. En beforeValidate porque los obligatorios se
     * validan despues de este hook y antes de beforeChange, y solo sobre
     * lo que este vacio: corregir algo a mano y que el siguiente guardado
     * lo pisara seria peor que no copiar nada.
     */
    beforeValidate: [
      async ({ data, req, operation }) => {
        if (!data?.presupuesto) return data
        const id =
          typeof data.presupuesto === 'object'
            ? (data.presupuesto as { id: number }).id
            : data.presupuesto
        const p = await req.payload
          .findByID({ collection: 'presupuestos', id, depth: 0, req })
          .catch(() => null)
        if (!p) return data

        const copiar = <T,>(actual: T, delPresupuesto: T) =>
          actual === undefined || actual === null || actual === '' ? delPresupuesto : actual

        data.titulo = copiar(data.titulo, p.titulo)
        data.cliente = copiar(data.cliente, p.cliente)
        data.clienteWhatsapp = copiar(data.clienteWhatsapp, p.clienteWhatsapp)
        data.descripcion = copiar(data.descripcion, p.descripcion)
        data.imagen = copiar(data.imagen, p.imagen)
        data.escala = copiar(data.escala, p.escala)
        data.alturaCm = copiar(data.alturaCm, p.alturaCm)
        data.base = copiar(data.base, p.base)
        data.acabado = copiar(data.acabado, p.acabado)
        data.envio = copiar(data.envio, p.envio)

        /*
         * Los que tienen valor por defecto, solo al crear.
         *
         * `copiar` mira si el campo viene vacio, y estos cuatro nunca
         * vienen vacios: traen su valor por defecto puesto por Payload.
         * El resultado era que un presupuesto de 5 semanas y 3 unidades
         * generaba una cotizacion que le prometia al cliente 4 semanas y
         * 1 unidad, sin que nada avisara. Es el mismo fallo que ya tuvo
         * `entrega` en Pedidos.
         *
         * Al crear manda el presupuesto; al editar manda lo que diga el
         * panel, que es lo que se acaba de escribir a mano.
         */
        if (operation === 'create') {
          if (p.semanas != null) data.semanas = p.semanas
          if (p.cantidad != null) data.cantidad = p.cantidad
          if (p.personajes != null) data.personajes = p.personajes
          if (p.piezasIntercambiables != null) {
            data.piezasIntercambiables = p.piezasIntercambiables
          }
        }
        data.precioBase = copiar(data.precioBase, p.precioFinal)
        // La solicitud viaja con el presupuesto: si el trabajo empezo en
        // la web, la cadena entera queda atada sin volver a buscarla.
        data.solicitud = copiar(data.solicitud, p.cotizacion)

        if (!data.lineas?.length && p.precioFinal) {
          // La figura va siempre, aunque no haya extras: sin esta linea el
          // cliente veria un total sin nada que lo explique.
          const extras = (p.lineasCliente ?? []).map((l) => ({
            concepto: l.concepto,
            monto: l.monto,
          }))
          const sumaExtras = extras.reduce((s, e) => s + (e.monto ?? 0), 0)
          data.lineas = [
            {
              concepto: (p.cantidad ?? 1) > 1 ? `Figura · ${p.cantidad} unidades` : 'Figura terminada',
              monto: Math.round(((p.precioFinal ?? 0) - sumaExtras) * 100) / 100,
            },
            ...extras,
          ]
        }
        /*
         * Que incluye, escrito aqui como filas de verdad.
         *
         * Antes la lista por defecto de Costos de produccion se aplicaba
         * al pintar el PDF, sin pasar por la cotizacion: el cliente leia
         * "Modelado y preparacion del archivo" en una pieza impresa de un
         * STL comprado, y no habia nada que borrar porque no estaba
         * escrito en ningun sitio.
         *
         * Solo al crear. Si luego borras una linea, se queda borrada.
         */
        if (operation === 'create' && !data.incluye?.length) {
          const origen = p.incluye?.length
            ? p.incluye
            : ((await req.payload.findGlobal({ slug: 'costos' })).incluye ?? [])
          data.incluye = origen.map((x) => ({ punto: x.punto }))
        }
        return data
      },
    ],
    beforeChange: [
      async ({ data, originalDoc, req }) => {
        /*
         * Se calcula sobre el documento entero, no sobre `data`.
         *
         * Payload le pasa a este hook unicamente los campos que llegaron
         * en la peticion. Una actualizacion parcial -por ejemplo la que
         * hace Pedidos al nacer, que manda solo { estado: 'aceptada' }-
         * traia `precioBase` vacio, el total salia cero, y el IGV y el
         * precio unitario se recalculaban sobre ese cero: la cotizacion
         * del cliente se quedaba en S/ 0 justo al aceptarla. Y de paso
         * `token` tambien llegaba vacio, asi que se generaba uno nuevo y
         * el enlace que ya estaba en su WhatsApp dejaba de abrir.
         *
         * Fusionar con originalDoc lo arregla de raiz: lo que no viene en
         * la peticion se conserva. En un create originalDoc no existe y
         * `d` es `data` tal cual.
         */
        const d = { ...(originalDoc ?? {}), ...data } as typeof data

        if (!d.token) data.token = nuevoCodigo()

        const costos = await req.payload.findGlobal({ slug: 'costos' })
        const pctIgv = (costos as { pctIgv?: number }).pctIgv ?? 18
        const r2 = (n: number) => Math.round(n * 100) / 100

        /*
         * El total es lo que se cobra, y de ahi se saca el IGV hacia atras.
         *
         * Antes el PDF listaba base + IGV y un total mayor que su suma: la
         * diferencia era la renta, que es un impuesto del taller y no algo
         * que el cliente tenga que pagar ni entender. Un cliente que suma
         * y no le cuadra pregunta, y con razon.
         */
        const total = Math.max(0, r2((d.precioBase ?? 0) + (d.ajuste ?? 0)))
        data.total = total
        data.subtotal = r2(total / (1 + pctIgv / 100))
        data.igv = r2(total - data.subtotal)
        data.pctIgv = pctIgv
        data.precioUnitario = r2(total / Math.max(1, d.cantidad || 1))
        data.etiqueta = 'Cotizacion - ' + rotulo(d.titulo, total, d.cliente, dia(d.createdAt))
        return data
      },
    ],
  },
  fields: [
    {
      name: 'pedidos',
      type: 'join',
      collection: 'pedidos',
      on: 'cotizacion',
      label: 'Pedidos abiertos con esta',
      admin: {
        position: 'sidebar',
        // El boton de "siguiente paso" ya crea la ficha enlazada. El de
        // Payload la crearia suelta, sin atar a nada, que es el error que
        // todo esto intenta evitar.
        allowCreate: false,
      },
    },
    {
      name: 'siguientePaso',
      type: 'ui',
      admin: {
        position: 'sidebar',
        components: { Field: '@/components/admin/SiguientePaso#PasoAPedido' },
      },
    },
    {
      // Lo que se lee en los desplegables. Lo arma el hook de arriba.
      name: 'etiqueta',
      type: 'text',
      admin: { hidden: true },
    },
    {
      name: 'estado',
      type: 'select',
      required: true,
      defaultValue: 'borrador',
      label: 'Estado',
      admin: { position: 'sidebar' },
      options: [
        { label: 'Borrador', value: 'borrador' },
        { label: 'Enviada al cliente', value: 'enviada' },
        { label: 'Aceptada', value: 'aceptada' },
        { label: 'Rechazada', value: 'rechazada' },
      ],
    },
    {
      /*
       * Una palabra sobre cada perdida.
       *
       * Sin esto, "rechazada" solo dice que no se vendio, y veinte
       * rechazadas no dicen nada mas que veinte veces lo mismo. Con el
       * motivo, esas veinte dicen si hay que bajar el precio, acortar el
       * plazo o contestar mas rapido, que son tres arreglos distintos y
       * caros de confundir.
       */
      name: 'motivo',
      type: 'select',
      label: 'Por qué no cerró',
      admin: {
        position: 'sidebar',
        condition: (data) => data?.estado === 'rechazada',
        description:
          'Márcalo al cerrarla, que en una semana ya no te acuerdas. El tablero las cuenta.',
      },
      options: Object.entries(MOTIVOS).map(([value, label]) => ({ label, value })),
    },
    {
      name: 'aceptadaEl',
      type: 'date',
      label: 'Aceptada el',
      admin: {
        position: 'sidebar',
        readOnly: true,
        date: { pickerAppearance: 'dayAndTime', displayFormat: 'd MMM yyyy, HH:mm' },
        description:
          'Lo pone el boton "Acepto esta cotizacion" de la pagina del cliente. Vacio = la acepto por WhatsApp o todavia no.',
        condition: (data) => Boolean(data?.aceptadaEl),
      },
    },
    {
      name: 'total',
      type: 'number',
      label: 'Total (S/)',
      admin: {
        position: 'sidebar',
        readOnly: true,
        components: { Field: '@/components/admin/ResumenCotizacion#ResumenCotizacion' },
      },
    },
    {
      name: 'token',
      type: 'text',
      unique: true,
      index: true,
      label: 'Enlace para el cliente',
      admin: {
        position: 'sidebar',
        readOnly: true,
        components: { Field: '@/components/admin/EnlaceCotizacion#EnlaceCotizacion' },
      },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'presupuesto',
          type: 'relationship',
          relationTo: 'presupuestos',
          label: 'Presupuesto del que sale',
          admin: {
            width: '50%',
            description:
              'Tu borrador con los gramos y las horas. Al guardar, esta cotizacion copia de el la pieza, la ficha y el precio, y sus numeros salen al lado para que veas que margen te queda.',
          },
        },
        {
          name: 'solicitud',
          type: 'relationship',
          relationTo: 'solicitudes',
          label: 'Solicitud de la web',
          admin: {
            width: '50%',
            description:
              'Se hereda del presupuesto si el trabajo empezo en la web. Solo deja constancia: no cambia nada del precio.',
          },
        },
      ],
    },
    {
      // Invisible: rellena los campos de abajo en cuanto eliges el
      // origen, para no mirar un formulario en blanco.
      name: 'copiarAlElegir',
      type: 'ui',
      admin: { components: { Field: '@/components/admin/Copiar#CopiarDelPresupuesto' } },
    },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Cotizacion',
          fields: [
            {
              name: 'titulo',
              type: 'text',
              label: 'Titulo de la pieza',
              admin: { description: 'Con un presupuesto enlazado se copia solo al guardar.' },
              validate: (valor: unknown, { data }: { data: { presupuesto?: unknown } }) => {
                if (typeof valor === 'string' && valor.trim()) return true
                if (data?.presupuesto) return true
                return 'Ponle un titulo, o enlaza arriba el presupuesto del que sale.'
              },
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'cliente',
                  type: 'text',
                  label: 'Cliente',
                  admin: { width: '50%', description: 'Se copia del presupuesto.' },
                },
                {
                  name: 'clienteWhatsapp',
                  type: 'text',
                  label: 'WhatsApp',
                  admin: {
                    width: '50%',
                    placeholder: '987654321',
                    description: 'Se copia del presupuesto.',
                  },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'precioBase',
                  type: 'number',
                  label: 'Precio del presupuesto (S/)',
                  admin: {
                    width: '50%',
                    description: 'Se copia del presupuesto. A mano si no hay ninguno.',
                  },
                },
                {
                  name: 'ajuste',
                  type: 'number',
                  label: 'Ajuste (S/)',
                  admin: {
                    width: '50%',
                    description: 'Se suma al total. En negativo es un descuento; en positivo redondea.',
                  },
                },
              ],
            },
            {
              name: 'lineas',
              type: 'array',
              label: 'Lo que ve el cliente desglosado',
              admin: { description: 'Se copia del presupuesto. Puedes retocarlo.' },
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
              name: 'nota',
              type: 'textarea',
              label: 'Nota',
              admin: {
                description:
                  'Para lo que no cabe en el resto: un acuerdo al que llegaron, una advertencia sobre el color, lo que no entra en el precio. Sale en el documento del cliente salvo que apagues la casilla de abajo.',
              },
            },
            {
              name: 'notaVisible',
              type: 'checkbox',
              defaultValue: true,
              label: 'Enseñarle la nota al cliente',
              admin: {
                condition: (_, hermanos) => Boolean(hermanos?.nota),
                description:
                  'Apagala para dejarla como apunte tuyo. El texto se guarda igual; simplemente no sale en el documento.',
              },
            },
            {
              name: 'incluye',
              type: 'array',
              label: 'Que incluye',
              admin: {
                description:
                  'Se copia de Utilitarios > Costos de produccion al crear la cotizacion. Borra lo que no aplique: una pieza impresa de un STL comprado no lleva modelado, y decirle al cliente que si es mentirle. Lo que quites no vuelve.',
              },
              fields: [{ name: 'punto', type: 'text', required: true }],
            },
          ],
        },
        {
          label: 'Ficha de la pieza',
          description: 'Lo que describe la pieza en el documento. Se copia del presupuesto.',
          fields: [
            { name: 'descripcion', type: 'textarea', label: 'Descripcion' },
            { name: 'imagen', type: 'upload', relationTo: 'media', label: 'Foto o referencia' },
            {
              type: 'row',
              fields: [
                {
                  name: 'escala',
                  type: 'select',
                  label: 'Escala',
                  admin: { width: '50%' },
                  options: ['1/4', '1/6', '1/7', '1/8', '1/10', '1/12', 'otra'].map((v) => ({
                    label: v,
                    value: v,
                  })),
                },
                { name: 'alturaCm', type: 'number', label: 'Alto (cm)', admin: { width: '50%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'personajes',
                  type: 'number',
                  defaultValue: 1,
                  label: 'Personajes',
                  admin: { width: '50%' },
                },
                {
                  name: 'cantidad',
                  type: 'number',
                  defaultValue: 1,
                  label: 'Unidades',
                  admin: { width: '50%' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'base',
                  type: 'select',
                  label: 'Base',
                  admin: { width: '50%' },
                  options: [
                    { label: 'Peana simple', value: 'peana' },
                    { label: 'Peana tematica', value: 'tematica' },
                    { label: 'Escenario', value: 'escenario' },
                    { label: 'Diorama', value: 'diorama' },
                  ],
                },
                {
                  name: 'acabado',
                  type: 'select',
                  label: 'Acabado',
                  admin: { width: '50%' },
                  options: [
                    { label: 'Basico', value: 'basico' },
                    { label: 'Medio', value: 'medio' },
                    { label: 'Premium', value: 'premium' },
                  ],
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'piezasIntercambiables',
                  type: 'number',
                  defaultValue: 0,
                  label: 'Piezas intercambiables',
                  admin: { width: '50%' },
                },
                {
                  name: 'semanas',
                  type: 'number',
                  defaultValue: 4,
                  label: 'Semanas de entrega',
                  admin: { width: '50%' },
                },
              ],
            },
            {
              name: 'envio',
              type: 'select',
              label: 'Entrega',
              options: [
                { label: 'Lima', value: 'lima' },
                { label: 'Provincia', value: 'provincia' },
                { label: 'Recojo en el taller', value: 'recojo' },
              ],
            },
          ],
        },
        {
          label: 'Numeros',
          description: 'Calculado al guardar, a partir del precio y el ajuste.',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'subtotal',
                  type: 'number',
                  label: 'Subtotal sin IGV',
                  admin: { width: '33%', readOnly: true },
                },
                { name: 'igv', type: 'number', label: 'IGV', admin: { width: '33%', readOnly: true } },
                {
                  name: 'pctIgv',
                  type: 'number',
                  label: '% IGV',
                  admin: { width: '34%', readOnly: true },
                },
              ],
            },
            {
              name: 'precioUnitario',
              type: 'number',
              label: 'Por unidad (S/)',
              admin: { readOnly: true },
            },
          ],
        },
      ],
    },
  ],
}
