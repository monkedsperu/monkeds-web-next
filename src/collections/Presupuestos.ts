import type { CollectionConfig, PayloadRequest } from 'payload'
import { soloStaff, soloSuperadmin } from '@/access'
import { adicionalesDe, costear, tarifasDesdeGlobal, type Tamano, type Trabajo } from '@/lib/costeo'
import { incluyeSegunTrabajo, trabajoDesdeServicio } from '@/lib/trabajo'
import { dia, rotulo } from '@/lib/etiqueta'
import { nuevoCodigo } from '@/lib/codigo'

/**
 * Tu calculadora de costes, dentro del panel.
 *
 * La pantalla está en pestañas y no en una sola columna larga a propósito:
 * para dar un precio solo hace falta la primera. El desglose y los textos
 * del PDF viven detrás, para cuando los necesites.
 *
 * Toda la colección es `soloStaff`, incluida la lectura. El PDF del cliente
 * no pasa por la API: lo sirve una página que busca por token y enseña
 * únicamente los campos que le competen.
 */
/**
 * Escribe en el presupuesto la lista de "que incluye" que le toca.
 *
 * Se escribe, no se aplica al pintar el PDF: esta es la pantalla donde
 * se decide la pieza y donde hay que poder quitar o añadir puntos. Y se
 * recorta segun lo que se vaya a hacer, para no prometerle impresion a
 * quien trae su figura ya impresa.
 */
async function ponerIncluye(data: Record<string, unknown>, req: PayloadRequest) {
  if ((data.incluye as unknown[] | undefined)?.length) return
  const costos = await req.payload.findGlobal({ slug: 'costos', req })
  const trabajo = (data.trabajo as Trabajo) ?? 'completo'
  data.incluye = incluyeSegunTrabajo(costos.incluye, trabajo).map((x) => ({ punto: x.punto }))
}

export const Presupuestos: CollectionConfig = {
  slug: 'presupuestos',
  labels: { singular: 'Presupuesto', plural: 'Presupuestos' },
  admin: {
    useAsTitle: 'etiqueta',
    defaultColumns: ['titulo', 'cliente', 'precioFinal', 'estado', 'updatedAt'],
    group: 'Ventas',
    description:
      'BORRADOR INTERNO. Tu calculadora: metes gramos, horas y extras y te dice el coste real, lo que te queda limpio y a que precio venderla. Esto no se le manda a nadie: cuando el numero te convenza, crea una Cotizacion a partir de el y eso es lo que ve el cliente.',
  },
  access: {
    read: soloStaff,
    create: soloStaff,
    update: soloStaff,
    delete: soloSuperadmin,
  },
  hooks: {
    /*
     * Lo que el cliente ya habia escrito en la web no se vuelve a teclear.
     * Solo lo que este vacio: si lo cambiaste a proposito (la escala que
     * pidio no cabe en su presupuesto, por ejemplo) el siguiente guardado
     * no te lo pisa. En la barra lateral se marca lo que quedo distinto.
     */
    beforeValidate: [
      async ({ data, req, operation }) => {
        /*
         * Que incluye, escrito aqui desde el primer momento.
         *
         * Es la pantalla donde se decide la pieza, asi que es donde hay
         * que poder quitar "obtencion del modelo" si el STL ya estaba, o
         * añadir "cupula de acrilico" si la lleva. Una lista que se
         * aplica por detras al pintar el PDF no se puede recortar.
         */
        if (!data?.cotizacion) {
          if (operation === 'create' && data) await ponerIncluye(data, req)
          return data
        }
        const id =
          typeof data.cotizacion === 'object'
            ? (data.cotizacion as { id: number }).id
            : data.cotizacion
        const s = await req.payload
          .findByID({ collection: 'solicitudes', id, depth: 0, req })
          .catch(() => null)
        if (!s) return data

        // Lo que pidio por la web decide que se hace y, con ello, que se
        // le promete y que se le cobra.
        if (operation === 'create' && s.servicio) data.trabajo = trabajoDesdeServicio(s.servicio)
        if (operation === 'create') await ponerIncluye(data, req)

        // Un titulo para poder guardar; se cambia en cuanto se sabe que es.
        if (!data.titulo) data.titulo = `Para ${s.contactoNombre ?? 'un cliente'}`
        if (!data.cliente && s.contactoNombre) data.cliente = s.contactoNombre
        if (!data.clienteWhatsapp && s.contactoWhatsapp) data.clienteWhatsapp = s.contactoWhatsapp
        // "indeciso" no es una escala: es que no supo cual queria.
        if (!data.escala && s.escala && s.escala !== 'indeciso') data.escala = s.escala
        /*
         * Lo que marco en la calculadora de la web.
         *
         * Al crear se copia aunque el campo "tenga" valor: varios llevan
         * uno por defecto (personajes 1, piezas 0) y un valor por defecto
         * no se distingue de uno escrito a mano. Al editar manda lo que
         * diga el formulario, que para entonces si es una decision.
         */
        for (const campo of [
          'personajes',
          'alturaCm',
          'piezasIntercambiables',
          'base',
          'acabado',
          'envio',
        ] as const) {
          const valor = (s as unknown as Record<string, unknown>)[campo]
          if (valor === undefined || valor === null) continue
          if (operation === 'create' || !data[campo]) data[campo] = valor
        }
        return data
      },
    ],
    beforeChange: [
      async ({ data, originalDoc, req }) => {
        /*
         * Se calcula sobre el documento entero, no sobre `data`.
         *
         * Payload solo manda aqui los campos que llegaron en la peticion:
         * una actualizacion parcial dejaba los gramos y las horas en cero
         * y el presupuesto se recalculaba vacio. Fusionar con originalDoc
         * conserva lo que no vino.
         */
        const d = { ...(originalDoc ?? {}), ...data } as typeof data

        // El token del enlace público se calcula una vez y no cambia, para
        // que un enlace ya enviado siga funcionando aunque edites.
        if (!d.token) data.token = nuevoCodigo()

        const [costos, precios] = await Promise.all([
          req.payload.findGlobal({ slug: 'costos' }),
          req.payload.findGlobal({ slug: 'precios' }),
        ])

        // Extras y envío: ya son precio de venta. Se guardan con su nombre
        // y su importe para que el PDF los liste aunque mañana cambien de
        // precio en el catálogo. La misma función la usa el resumen que
        // calcula en vivo mientras escribes, para que no haya dos precios.
        const adicionales = adicionalesDe(precios, d.extras as string[], d.envio)

        const c = costear(
          {
            gramosResina: d.gramosResina ?? 0,
            horasResina: d.horasResina ?? 0,
            gramosFilamento: d.gramosFilamento ?? 0,
            horasFilamento: d.horasFilamento ?? 0,
            horasTrabajo: d.horasTrabajo ?? 0,
            tamano: (d.tamano ?? 'chica') as Tamano,
            trabajo: (d.trabajo ?? 'completo') as Trabajo,
            cantidad: d.cantidad ?? 1,
          },
          tarifasDesdeGlobal(costos as unknown as Record<string, unknown>),
          adicionales,
          d.precioManual,
        )

        // Se guardan calculados y no virtuales a propósito: un presupuesto
        // enviado tiene que seguir diciendo lo mismo dentro de seis meses,
        // aunque para entonces la resina cueste otra cosa.
        data.mezclaResina = c.mezcla.resina
        data.mezclaFilamento = c.mezcla.filamento
        data.desglose = c.lineas.map((l) => ({ concepto: l.concepto, monto: l.monto }))
        data.lineasCliente = adicionales.map((a) => ({ concepto: a.concepto, monto: a.monto }))
        data.subtotal = c.subtotal
        data.utilidad = c.utilidad
        data.valorNeto = c.valorNeto
        data.baseImponible = c.baseImponible
        data.igv = c.igv
        data.renta = c.renta

        /*
         * Forzar el precio cede la ganancia, no los costes.
         *
         * Lo resuelve `costear`, que recalcula la base, el IGV, la renta
         * y la utilidad a partir del precio puesto a mano. Antes se
         * escalaba el IGV en proporcion y la utilidad se quedaba como
         * estaba: el panel seguia diciendo que ganabas lo mismo despues
         * de rebajar, que es mentir justo donde mas importa.
         */
        data.precioFinal = c.precioFinal
        data.precioCalculado = c.precioCalculado
        data.precioUnitario = c.precioUnitario
        data.etiqueta =
          'Presupuesto - ' + rotulo(d.titulo, c.precioFinal, d.cliente, dia(d.createdAt))

        return data
      },
    ],
  },
  fields: [
    {
      name: 'cotizaciones',
      type: 'join',
      collection: 'cotizaciones',
      on: 'presupuesto',
      label: 'Cotizaciones hechas con esto',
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
        components: { Field: '@/components/admin/SiguientePaso#PasoACotizacion' },
      },
    },
    {
      // Invisible: rellena los campos de abajo en cuanto eliges el
      // origen, para no mirar un formulario en blanco.
      name: 'copiarAlElegir',
      type: 'ui',
      admin: { components: { Field: '@/components/admin/Copiar#CopiarDeLaSolicitud' } },
    },
    {
      // Lo que se lee en los desplegables. Lo arma el hook de arriba.
      name: 'etiqueta',
      type: 'text',
      admin: { hidden: true },
    },
    // ── Barra lateral: lo que miras sin tener que buscar ───────────────
    {
      name: 'estado',
      type: 'select',
      required: true,
      defaultValue: 'borrador',
      admin: { position: 'sidebar' },
      options: [
        { label: 'Borrador', value: 'borrador' },
        { label: 'Enviado', value: 'enviado' },
        { label: 'Aceptado', value: 'aceptado' },
        { label: 'Rechazado', value: 'rechazado' },
      ],
    },
    {
      name: 'precioFinal',
      type: 'number',
      label: 'Precio final (S/)',
      admin: {
        position: 'sidebar',
        readOnly: true,
        components: { Field: '@/components/admin/PrecioResumen#PrecioResumen' },
      },
    },
    {
      name: 'resumenPeticion',
      type: 'ui',
      admin: {
        position: 'sidebar',
        components: { Field: '@/components/admin/ResumenSolicitud#ResumenSolicitud' },
      },
    },
    {
      name: 'token',
      type: 'text',
      // La pagina publica /presupuesto/[token] busca por esta columna.
      // Sin indice es un recorrido de tabla; pedidos y cotizaciones si lo
      // tenian y este se quedo atras.
      index: true,
      label: 'Enlace antiguo',
      admin: {
        // Oculto, no borrado: los presupuestos que ya se mandaron con este
        // enlace tienen que seguir abriendo. Lo nuevo va por la cotizacion.
        hidden: true,
      },
    },

    {
      type: 'tabs',
      tabs: [
        // ══ 1. Lo único imprescindible ═════════════════════════════════
        {
          label: 'Presupuesto',
          description:
            'Con esto ya sale un precio, y se ve a la derecha mientras escribes. El desgaste de la maquina, la luz, el margen por fallas, las pinturas y el empaque salen solos de estas horas y estos gramos: sus tarifas estan en Utilitarios > Costos de produccion. Lo demas es opcional.',
          fields: [
            {
              /*
               * El campo se llama `cotizacion` por historia: era el nombre
               * de la coleccion de peticiones de la web antes de pasar a
               * llamarse Solicitudes. Apunta a `solicitudes`, que es lo que
               * importa; renombrar la columna no valia una migracion.
               */
              name: 'cotizacion',
              type: 'relationship',
              relationTo: 'solicitudes',
              label: 'Solicitud de la web',
              admin: {
                description:
                  'Si el cliente empezo por el formulario de la web, enlazalo: al lado veras el rango que la calculadora le enseño, para que tu precio caiga cerca y no le des bastante menos ni bastante mas de lo que ya tiene en la cabeza.',
              },
            },
            {
              name: 'trabajo',
              type: 'select',
              required: true,
              defaultValue: 'completo',
              label: 'Que hacemos',
              admin: {
                description:
                  'Decide que se cobra y que se le promete. En solo impresion no se cobran pinturas ni se promete pintado; en solo pintado no se promete imprimir. Si viene de la web, lo que pidio alli.',
              },
              options: [
                { label: 'La pieza entera', value: 'completo' },
                { label: 'Solo impresion - la pinta el', value: 'impresion' },
                { label: 'Solo pintado - trae su figura', value: 'pintado' },
              ],
            },
            {
              name: 'titulo',
              type: 'text',
              validate: (valor: unknown, { data }: { data: { cotizacion?: unknown } }) => {
                if (typeof valor === 'string' && valor.trim()) return true
                if (data?.cotizacion) return true
                return 'Ponle un nombre, aunque sea provisional.'
              },
              label: 'Qué es',
              admin: { placeholder: 'Dr. Doom escala 1/6 con base de ruinas' },
            },
            {
              type: 'row',
              fields: [
                { name: 'cliente', type: 'text', label: 'Cliente', admin: { width: '50%' } },
                {
                  name: 'clienteWhatsapp',
                  type: 'text',
                  label: 'WhatsApp',
                  admin: { width: '50%', placeholder: '987654321' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'tamano',
                  type: 'select',
                  required: true,
                  defaultValue: 'chica',
                  label: 'Tamaño',
                  admin: { width: '34%', description: 'Decide pinturas y empaque.' },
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
                  admin: { width: '33%' },
                },
                {
                  name: 'horasTrabajo',
                  type: 'number',
                  defaultValue: 0,
                  label: 'Horas de trabajo',
                  admin: { width: '33%', description: 'Preparar, limpiar, lijar, pintar, empacar.' },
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
                  admin: { width: '25%', description: 'Lo que dice el slicer, con soportes.' },
                },
                {
                  name: 'horasResina',
                  type: 'number',
                  defaultValue: 0,
                  label: 'Horas de resina',
                  admin: { width: '25%' },
                },
                {
                  name: 'gramosFilamento',
                  type: 'number',
                  defaultValue: 0,
                  label: 'Filamento (g)',
                  admin: { width: '25%' },
                },
                {
                  name: 'horasFilamento',
                  type: 'number',
                  defaultValue: 0,
                  label: 'Horas de FDM',
                  admin: { width: '25%' },
                },
              ],
            },
          ],
        },

        // ══ 2. La ficha que ve el cliente ══════════════════════════════
        {
          label: 'Ficha de la pieza',
          description:
            'Describe la pieza. No sale de aqui: la cotizacion que hagas con este presupuesto se la copia, y eso es lo que ve el cliente. Lo que dejes vacio no aparece.',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'escala',
                  type: 'select',
                  label: 'Escala',
                  admin: { width: '33%' },
                  options: ['1/10', '1/8', '1/6', '1/4', 'otra'].map((v) => ({ label: v, value: v })),
                },
                {
                  name: 'personajes',
                  type: 'number',
                  defaultValue: 1,
                  min: 1,
                  label: 'Personajes',
                  admin: { width: '33%' },
                },
                {
                  name: 'alturaCm',
                  type: 'number',
                  label: 'Alto total (cm)',
                  admin: { width: '34%' },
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
                    { label: 'Peana temática', value: 'tematica' },
                    { label: 'Escenario', value: 'escenario' },
                    { label: 'Diorama', value: 'diorama' },
                  ],
                },
                {
                  name: 'acabado',
                  type: 'select',
                  label: 'Nivel de acabado',
                  admin: { width: '50%' },
                  options: [
                    { label: 'Básico', value: 'basico' },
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
                  min: 0,
                  label: 'Piezas intercambiables',
                  admin: { width: '50%', description: 'Cabezas, manos o armas de repuesto.' },
                },
                {
                  name: 'semanas',
                  type: 'number',
                  defaultValue: 4,
                  label: 'Entrega (semanas)',
                  admin: { width: '50%' },
                },
              ],
            },
            {
              name: 'extras',
              type: 'select',
              hasMany: true,
              label: 'Extras',
              admin: {
                description: 'Se cobran aparte, al precio del catálogo. Suman al total.',
              },
              options: [
                { label: 'Luces LED', value: 'led' },
                { label: 'Placa grabada', value: 'placa' },
              ],
            },
            {
              name: 'envio',
              type: 'select',
              defaultValue: 'lima',
              label: '¿A dónde se envía?',
              options: [
                { label: 'Lima — tarifa plana', value: 'lima' },
                { label: 'Provincia — Olva a agencia', value: 'provincia' },
                { label: 'Recojo en el taller o feria — gratis', value: 'recojo' },
              ],
            },
            {
              name: 'descripcion',
              type: 'textarea',
              label: 'Descripción para el cliente',
              admin: { description: 'Lo que va bajo el título. Sin hablar de costes ni de horas.' },
            },
            {
              name: 'imagen',
              type: 'upload',
              relationTo: 'media',
              label: 'Imagen de referencia',
            },
            {
              name: 'incluye',
              type: 'array',
              label: 'Qué incluye',
              admin: {
                description:
                  'Viene puesto al crear el presupuesto. Quita aquí lo que esta pieza no lleve y añade lo que sí: la cotización se lleva esta lista tal cual, y es lo que lee el cliente.',
              },
              fields: [{ name: 'punto', type: 'text', required: true }],
            },
          ],
        },

        // ══ 3. El detalle, para cuando haga falta ══════════════════════
        {
          label: 'Números',
          description: 'Calculado al guardar. Nada de esto lo ve el cliente.',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'precioManual',
                  type: 'number',
                  label: 'Forzar el precio (S/)',
                  admin: {
                    width: '50%',
                    description: 'Vacío = se usa el calculado. Esto fija el total entero.',
                  },
                },
                {
                  name: 'precioUnitario',
                  type: 'number',
                  label: 'Por unidad (S/)',
                  admin: { width: '100%', readOnly: true },
                },
              ],
            },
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
              label: 'Costes de producción',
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
              name: 'lineasCliente',
              type: 'array',
              label: 'Extras y envío',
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
                { name: 'subtotal', type: 'number', label: 'Coste de producción', admin: { width: '33%', readOnly: true } },
                { name: 'utilidad', type: 'number', label: 'Utilidad', admin: { width: '33%', readOnly: true } },
                { name: 'valorNeto', type: 'number', label: 'Valor neto', admin: { width: '34%', readOnly: true } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'baseImponible', type: 'number', label: 'Base imponible', admin: { width: '33%', readOnly: true } },
                { name: 'igv', type: 'number', label: 'IGV', admin: { width: '33%', readOnly: true } },
                { name: 'renta', type: 'number', label: 'Renta RER', admin: { width: '34%', readOnly: true } },
              ],
            },
            {
              name: 'precioCalculado',
              type: 'number',
              label: 'Precio calculado (S/)',
              admin: { readOnly: true },
            },
          ],
        },
      ],
    },
  ],
}
