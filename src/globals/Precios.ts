import type { GlobalConfig } from 'payload'
import { publico, soloStaff } from '@/access'
import { revalidar } from '@/lib/revalidar'

/**
 * Tabla de precios de referencia. La leen la pagina de servicios y el
 * estimador de STL, para que no haya números escritos a mano en el codigo.
 */
export const Precios: GlobalConfig = {
  slug: 'precios',
  label: 'Precios de referencia',
  admin: { group: 'Catálogo' },
  access: { read: publico, update: soloStaff },
  // Las dos paginas que leen estos precios se prerenderizan en el build.
  hooks: { afterChange: [() => void revalidar('/servicios', '/cotizar')] },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'pctSoloImpresion',
          type: 'number',
          defaultValue: 45,
          min: 1,
          max: 99,
          label: 'Solo impresion (% del precio)',
          admin: {
            width: '50%',
            description:
              'Que parte del precio de catalogo es imprimir. El cliente pinta el, asi que no paga el pintado.',
          },
        },
        {
          name: 'pctSoloPintado',
          type: 'number',
          defaultValue: 55,
          min: 1,
          max: 99,
          label: 'Solo pintado (% del precio)',
          admin: {
            width: '50%',
            description:
              'Que parte es pintar. El cliente trae su figura, asi que no paga la impresion. Entre los dos suelen sumar algo mas de 100: montar y empacar se hace en los dos casos.',
          },
        },
      ],
    },
    {
      name: 'escalas',
      type: 'array',
      label: 'Figura completa por escala',
      admin: {
        description:
          'Precio "desde" con base básica. 1/6 y 1/10 son tus números reales; 1/8 y 1/4 son estimados, corrigelos.',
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
      label: 'Servicio de impresión 3D',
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
      label: 'Pintado profesional por tamaño',
      defaultValue: [
        { nombre: 'Hasta 12 cm', hastaCm: 12, precio: 120 },
        { nombre: '12 a 20 cm', hastaCm: 20, precio: 220 },
        { nombre: '20 a 32 cm', hastaCm: 32, precio: 400 },
        { nombre: 'Más de 32 cm', hastaCm: 300, precio: 700 },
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
      fields: [{ name: 'minimo', type: 'number', defaultValue: 250, label: 'Desde (S/)' }],
    },
    {
      type: 'collapsible',
      label: 'Cotizador de la web',
      admin: {
        description:
          'Lo que calcula el formulario "Arma tu pedido". Cambia estos números y la web se actualiza sola.',
      },
      fields: [
        {
          name: 'factorPersonajeExtra',
          type: 'number',
          required: true,
          defaultValue: 0.8,
          min: 0.1,
          max: 1,
          label: 'Factor por personaje extra',
          admin: { description: '0.8 = cada personaje adicional cuesta el 80%, porque comparten montaje.' },
        },
        {
          name: 'piezaIntercambiable',
          type: 'number',
          required: true,
          defaultValue: 60,
          min: 0,
          label: 'Pieza intercambiable (S/ c/u)',
          admin: { description: 'Cabezas, manos o armas de repuesto.' },
        },
        {
          name: 'bases',
          type: 'array',
          label: 'Tipos de base',
          defaultValue: [
            { clave: 'peana', nombre: 'Peana simple', detalle: 'Disco o cuadrado liso', recargo: 0 },
            { clave: 'tematica', nombre: 'Peana temática', detalle: 'Suelo, roca, textura', recargo: 18 },
            { clave: 'escenario', nombre: 'Escenario', detalle: 'Entorno con elementos', recargo: 45 },
            { clave: 'diorama', nombre: 'Diorama', detalle: 'Escena completa', recargo: 90 },
          ],
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'clave', type: 'text', required: true, admin: { width: '20%' } },
                { name: 'nombre', type: 'text', required: true, admin: { width: '30%' } },
                { name: 'detalle', type: 'text', admin: { width: '30%' } },
                {
                  name: 'recargo',
                  type: 'number',
                  required: true,
                  defaultValue: 0,
                  label: 'Recargo (%)',
                  admin: { width: '20%' },
                },
              ],
            },
          ],
        },
        {
          name: 'acabados',
          type: 'array',
          label: 'Niveles de acabado',
          defaultValue: [
            { clave: 'basico', nombre: 'Básico', detalle: 'Colores planos, sombras simples y sellado mate.', factor: 1 },
            { clave: 'medio', nombre: 'Medio', detalle: 'Degradados con aerógrafo, luces y sombras trabajadas.', factor: 1.35 },
            { clave: 'premium', nombre: 'Premium', detalle: 'Capas translúcidas, textura de piel, ojos al detalle y desgastes.', factor: 1.8 },
          ],
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'clave', type: 'text', required: true, admin: { width: '20%' } },
                { name: 'nombre', type: 'text', required: true, admin: { width: '25%' } },
                { name: 'detalle', type: 'text', admin: { width: '40%' } },
                {
                  name: 'factor',
                  type: 'number',
                  required: true,
                  defaultValue: 1,
                  label: 'Multiplica',
                  admin: { width: '15%' },
                },
              ],
            },
          ],
        },
        {
          name: 'extras',
          type: 'array',
          label: 'Extras',
          defaultValue: [
            { clave: 'led', nombre: 'Luces LED', precio: 200 },
            { clave: 'placa', nombre: 'Placa grabada', precio: 45 },
          ],
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'clave', type: 'text', required: true, admin: { width: '30%' } },
                { name: 'nombre', type: 'text', required: true, admin: { width: '40%' } },
                {
                  name: 'precio',
                  type: 'number',
                  required: true,
                  label: 'S/',
                  admin: { width: '30%' },
                },
              ],
            },
          ],
        },
        {
          name: 'envios',
          type: 'array',
          label: 'Envíos (tarifa plana)',
          defaultValue: [
            { clave: 'lima', nombre: 'Lima', detalle: 'Tarifa plana', precio: 20 },
            { clave: 'provincia', nombre: 'Provincia', detalle: 'Olva a agencia', precio: 40 },
            { clave: 'recojo', nombre: 'Recojo o feria', detalle: 'En el taller o nos vemos', precio: 0 },
          ],
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'clave', type: 'text', required: true, admin: { width: '20%' } },
                { name: 'nombre', type: 'text', required: true, admin: { width: '30%' } },
                { name: 'detalle', type: 'text', admin: { width: '30%' } },
                {
                  name: 'precio',
                  type: 'number',
                  required: true,
                  defaultValue: 0,
                  label: 'S/',
                  admin: { width: '20%' },
                },
              ],
            },
          ],
        },
        {
          type: 'row',
          fields: [
            {
              name: 'margenEstimado',
              type: 'number',
              required: true,
              defaultValue: 8,
              min: 0,
              max: 40,
              label: 'Margen del rango (%)',
              admin: { width: '50%', description: 'El cotizador muestra un rango de ± este porcentaje.' },
            },
            {
              name: 'umbralAdelanto30',
              type: 'number',
              required: true,
              defaultValue: 1000,
              label: 'Adelanto baja a 30% sobre (S/)',
              admin: { width: '50%' },
            },
          ],
        },
      ],
    },
    {
      name: 'nota',
      type: 'textarea',
      label: 'Nota legal de los precios',
      defaultValue:
        'Precios de referencia en soles. El precio final depende del modelo, el tamaño, la complejidad del pintado y la base. Te confirmamos por WhatsApp antes de empezar.',
    },
  ],
}
