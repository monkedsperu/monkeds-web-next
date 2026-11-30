import type { GlobalConfig } from 'payload'
import { publico, soloStaff } from '@/access'

/**
 * Tabla de precios de referencia. La leen la pagina de servicios y el
 * estimador de STL, para que no haya numeros escritos a mano en el codigo.
 */
export const Precios: GlobalConfig = {
  slug: 'precios',
  label: 'Precios de referencia',
  admin: { group: 'Catalogo' },
  access: { read: publico, update: soloStaff },
  fields: [
    {
      name: 'escalas',
      type: 'array',
      label: 'Figura completa por escala',
      admin: {
        description:
          'Precio "desde" con base basica. 1/6 y 1/10 son tus numeros reales; 1/8 y 1/4 son estimados, corrigelos.',
      },
      defaultValue: [
        { escala: '1/10', alturaAprox: 18, precioBase: 250, confirmado: true },
        { escala: '1/8', alturaAprox: 22, precioBase: 350, confirmado: false },
        { escala: '1/6', alturaAprox: 30, precioBase: 600, confirmado: true },
        { escala: '1/4', alturaAprox: 45, precioBase: 1200, confirmado: false },
      ],
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'escala', type: 'text', required: true, admin: { width: '25%' } },
            {
              name: 'alturaAprox',
              type: 'number',
              required: true,
              label: 'Altura (cm)',
              admin: { width: '25%' },
            },
            {
              name: 'precioBase',
              type: 'number',
              required: true,
              label: 'Desde (S/)',
              admin: { width: '25%' },
            },
            {
              name: 'confirmado',
              type: 'checkbox',
              label: 'Precio confirmado',
              admin: { width: '25%' },
            },
          ],
        },
      ],
    },
    {
      type: 'group',
      name: 'impresion',
      label: 'Servicio de impresion 3D',
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'precioPorCm3',
              type: 'number',
              required: true,
              defaultValue: 2,
              label: 'S/ por cm3 de resina',
              admin: { width: '50%', description: 'Lo usa el estimador automatico.' },
            },
            {
              name: 'minimo',
              type: 'number',
              required: true,
              defaultValue: 40,
              label: 'Cobro minimo (S/)',
              admin: { width: '50%' },
            },
          ],
        },
      ],
    },
    {
      name: 'pintado',
      type: 'array',
      label: 'Pintado profesional por tamano',
      defaultValue: [
        { nombre: 'Hasta 12 cm', hastaCm: 12, precio: 120 },
        { nombre: '12 a 20 cm', hastaCm: 20, precio: 220 },
        { nombre: '20 a 32 cm', hastaCm: 32, precio: 400 },
        { nombre: 'Mas de 32 cm', hastaCm: 300, precio: 700 },
      ],
      admin: { description: 'Estimados de arranque: ajustalos a lo que cobras.' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'nombre', type: 'text', required: true, admin: { width: '40%' } },
            {
              name: 'hastaCm',
              type: 'number',
              required: true,
              label: 'Hasta (cm)',
              admin: { width: '30%' },
            },
            {
              name: 'precio',
              type: 'number',
              required: true,
              label: 'Desde (S/)',
              admin: { width: '30%' },
            },
          ],
        },
      ],
    },
    {
      type: 'group',
      name: 'modelado',
      label: 'Modelado 3D',
      fields: [
        {
          name: 'minimo',
          type: 'number',
          defaultValue: 250,
          label: 'Desde (S/)',
        },
      ],
    },
    {
      name: 'nota',
      type: 'textarea',
      label: 'Nota legal de los precios',
      defaultValue:
        'Precios de referencia en soles. El precio final depende del modelo, el tamano, la complejidad del pintado y la base. Te confirmamos por WhatsApp antes de empezar.',
    },
  ],
}
