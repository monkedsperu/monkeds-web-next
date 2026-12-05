import type { GlobalConfig } from 'payload'
import { soloStaff } from '@/access'

/**
 * Lo que cuesta producir, en números. Alimenta el módulo de presupuestos.
 *
 * `read` es soloStaff a propósito, no `publico` como el global de Precios:
 * aquí está tu margen, lo que cobras la hora y lo que te cuesta la resina.
 * Nada de esto puede salir en una respuesta de la API pública.
 */
export const Costos: GlobalConfig = {
  slug: 'costos',
  label: 'Costos de producción',
  admin: {
    group: 'Utilitarios',
    description:
      'Las tarifas con las que se calculan tus presupuestos. Cámbialas cuando suba la resina o el dólar, y todos los presupuestos nuevos salen con los números al día.',
  },
  access: { read: soloStaff, update: soloStaff },
  fields: [
    {
      type: 'collapsible',
      label: 'Materiales y máquinas',
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'tipoCambio',
              type: 'number',
              required: true,
              defaultValue: 3.5,
              label: 'Tipo de cambio (S/ por USD)',
              admin: { width: '100%', description: 'La resina y el filamento se compran en dólares.' },
            },
          ],
        },
        {
          type: 'row',
          fields: [
            {
              name: 'resinaPrecioKgUsd',
              type: 'number',
              required: true,
              defaultValue: 20,
              label: 'Resina: precio por kg (USD)',
              admin: { width: '33%' },
            },
            {
              name: 'resinaDepreciacionHora',
              type: 'number',
              required: true,
              defaultValue: 1,
              label: 'Resina: depreciación por hora (S/)',
              admin: { width: '33%', description: 'Fondo para reponer la GKTwo y las estaciones.' },
            },
            {
              name: 'resinaElectricidadHora',
              type: 'number',
              required: true,
              defaultValue: 0.3,
              label: 'Resina: luz por hora (S/)',
              admin: { width: '34%' },
            },
          ],
        },
        {
          type: 'row',
          fields: [
            {
              name: 'filamentoPrecioKgUsd',
              type: 'number',
              required: true,
              defaultValue: 20,
              label: 'Filamento: precio por kg (USD)',
              admin: { width: '33%' },
            },
            {
              name: 'filamentoDepreciacionHora',
              type: 'number',
              required: true,
              defaultValue: 0.6,
              label: 'Filamento: depreciación por hora (S/)',
              admin: { width: '33%', description: 'Una FDM es más barata de tener que una de resina.' },
            },
            {
              name: 'filamentoElectricidadHora',
              type: 'number',
              required: true,
              defaultValue: 0.25,
              label: 'Filamento: luz por hora (S/)',
              admin: { width: '34%' },
            },
          ],
        },
      ],
    },
    {
      type: 'collapsible',
      label: 'Trabajo',
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'pagoPorHora',
              type: 'number',
              required: true,
              defaultValue: 10,
              label: 'Pago por hora de trabajo (S/)',
              admin: { width: '50%' },
            },
            {
              name: 'pctTecnico',
              type: 'number',
              required: true,
              defaultValue: 70,
              min: 0,
              max: 100,
              label: '% para la parte técnica',
              admin: {
                width: '50%',
                description: 'El resto va a la parte comercial. 70 significa 70/30.',
              },
            },
          ],
        },
      ],
    },
    {
      type: 'collapsible',
      label: 'Insumos y márgenes',
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'insumosTaller',
              type: 'number',
              required: true,
              defaultValue: 3,
              label: 'Insumos de taller por proyecto (S/)',
              admin: { width: '33%', description: 'Guantes, papel, alcohol.' },
            },
            {
              name: 'pctFallas',
              type: 'number',
              required: true,
              defaultValue: 10,
              label: '% de margen por fallas',
              admin: { width: '33%', description: 'Colchón sobre el material: impresiones fallidas y mermas.' },
            },
            {
              name: 'pctGanancia',
              type: 'number',
              required: true,
              defaultValue: 60,
              label: '% de ganancia',
              admin: { width: '34%', description: 'Lo que queda para la empresa sobre el coste de producción.' },
            },
          ],
        },
        {
          name: 'porTamano',
          type: 'group',
          label: 'Pinturas y empaque, según el tamaño',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'chicaPinturas', type: 'number', required: true, defaultValue: 5, label: 'Chica: pinturas (S/)', admin: { width: '50%' } },
                { name: 'chicaPackaging', type: 'number', required: true, defaultValue: 3, label: 'Chica: empaque (S/)', admin: { width: '50%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'medianaPinturas', type: 'number', required: true, defaultValue: 10, label: 'Mediana: pinturas (S/)', admin: { width: '50%' } },
                { name: 'medianaPackaging', type: 'number', required: true, defaultValue: 6, label: 'Mediana: empaque (S/)', admin: { width: '50%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'grandePinturas', type: 'number', required: true, defaultValue: 18, label: 'Grande: pinturas (S/)', admin: { width: '50%' } },
                { name: 'grandePackaging', type: 'number', required: true, defaultValue: 10, label: 'Grande: empaque (S/)', admin: { width: '50%' } },
              ],
            },
          ],
        },
      ],
    },
    {
      type: 'collapsible',
      label: 'Impuestos',
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'pctIgv',
              type: 'number',
              required: true,
              defaultValue: 18,
              label: '% IGV',
              admin: { width: '50%', description: 'Se traslada al cliente.' },
            },
            {
              name: 'pctRenta',
              type: 'number',
              required: true,
              defaultValue: 1.5,
              label: '% Impuesto a la renta (RER)',
              admin: { width: '50%' },
            },
          ],
        },
      ],
    },
    {
      type: 'collapsible',
      label: 'Lo que ve el cliente en el presupuesto',
      fields: [
        {
          name: 'validezDias',
          type: 'number',
          required: true,
          defaultValue: 15,
          label: 'Días de validez del presupuesto',
          admin: { description: 'Te protege de una subida de la resina o del dólar.' },
        },
        {
          name: 'incluye',
          type: 'array',
          label: 'Qué incluye, por defecto',
          admin: {
            description:
              'Esta lista se copia a cada cotizacion nueva, y ahi puedes quitar o añadir lo que haga falta sin tocar esta. "Obtencion del modelo" vale igual si lo modelas tu que si lo compras, asi que no hay que borrarlo en cada pieza.',
          },
          defaultValue: [
            { punto: 'Obtención del modelo 3D', cuando: 'impresion' },
            { punto: 'Impresión en resina de alta definición', cuando: 'impresion' },
            { punto: 'Limpieza, curado y lijado de capas', cuando: 'impresion' },
            { punto: 'Pintado a mano con pinturas de modelismo', cuando: 'pintado' },
            { punto: 'Base o peana según lo acordado', cuando: 'siempre' },
            { punto: 'Empaque protegido para transporte', cuando: 'siempre' },
          ],
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'punto', type: 'text', required: true, admin: { width: '65%' } },
                {
                  name: 'cuando',
                  type: 'select',
                  required: true,
                  defaultValue: 'siempre',
                  label: 'Cuando aplica',
                  admin: {
                    width: '35%',
                    description:
                      'Un encargo de solo pintado no lleva los puntos de impresion, y al reves.',
                  },
                  options: [
                    { label: 'Siempre', value: 'siempre' },
                    { label: 'Si hay impresion', value: 'impresion' },
                    { label: 'Si hay pintado', value: 'pintado' },
                  ],
                },
              ],
            },
          ],
        },
        {
          name: 'condiciones',
          type: 'textarea',
          label: 'Condiciones de pago',
          defaultValue:
            'Adelanto del 50% para empezar. El saldo contra entrega, antes del envío.\nPagos por Yape o transferencia bancaria. Emitimos boleta o factura.',
        },
      ],
    },
  ],
}
