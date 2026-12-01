import type { GlobalConfig } from 'payload'
import { publico, soloStaff } from '@/access'

export const Configuracion: GlobalConfig = {
  slug: 'configuracion',
  label: 'Configuracion del sitio',
  admin: { group: 'Sistema' },
  access: { read: publico, update: soloStaff },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Marca',
          fields: [
            { name: 'marca', type: 'text', required: true, defaultValue: 'Monkeds', label: 'Marca' },
            {
              name: 'tagline',
              type: 'text',
              required: true,
              defaultValue: 'Detalle de museo, hecho a pedido',
              label: 'Frase principal',
            },
            {
              name: 'descripcionCorta',
              type: 'textarea',
              maxLength: 160,
              label: 'Descripcion para Google',
              defaultValue:
                'Figuras de colección en resina, impresión 3D de alta definición y pintado artesanal. Hechas a pedido en Perú.',
            },
            { name: 'logo', type: 'upload', relationTo: 'media', label: 'Logo (SVG)' },
            {
              name: 'ogImagen',
              type: 'upload',
              relationTo: 'media',
              label: 'Imagen para compartir (1200 × 630)',
              admin: {
                description:
                  'La miniatura que sale cuando pegas el link de monkeds.com en WhatsApp o Instagram. Horizontal, con una pieza bien iluminada. Las piezas usan su propia foto.',
              },
            },
            {
              name: 'fotoTaller',
              type: 'upload',
              relationTo: 'media',
              label: 'Foto del taller (horizontal)',
              admin: {
                description:
                  'Sale grande en "Quiénes somos". La mesa de trabajo, el aerógrafo, las piezas a medio pintar: lo que demuestra que esto se hace a mano.',
              },
            },
            {
              name: 'galeriaTaller',
              type: 'array',
              label: 'Más fotos del taller',
              maxRows: 8,
              labels: { singular: 'Foto', plural: 'Fotos' },
              admin: {
                description:
                  'Salen en una tira debajo de la foto grande, en "Quiénes somos". Manos pintando, la impresora abierta, piezas en gris, la feria. Vertical u horizontal, da igual.',
              },
              fields: [
                { name: 'imagen', type: 'upload', relationTo: 'media', required: true },
                { name: 'pie', type: 'text', label: 'Pie de foto' },
              ],
            },
          ],
        },
        {
          label: 'Contacto',
          fields: [
            {
              name: 'whatsapp',
              type: 'text',
              required: true,
              defaultValue: '51933005573',
              label: 'Numero de WhatsApp',
              admin: { description: 'Formato internacional sin + ni espacios.' },
            },
            {
              name: 'horarioNota',
              type: 'text',
              defaultValue: 'Te respondemos en cuanto podamos.',
              label: 'Nota de horario',
              admin: { description: 'Se muestra junto al boton de WhatsApp.' },
            },
            { name: 'email', type: 'email', label: 'Email de contacto' },
            {
              type: 'row',
              fields: [
                { name: 'instagram', type: 'text', label: 'Instagram', admin: { width: '50%' } },
                { name: 'tiktok', type: 'text', label: 'TikTok', admin: { width: '50%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'facebook', type: 'text', label: 'Facebook', admin: { width: '50%' } },
                { name: 'cults3d', type: 'text', label: 'Cults3D', admin: { width: '50%' } },
              ],
            },
          ],
        },
        {
          label: 'Pagos',
          description: 'Sin pasarela: el cliente paga a Yape o por transferencia y tu confirmas.',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'yapeNumero',
                  type: 'text',
                  label: 'Numero de Yape',
                  admin: { width: '50%' },
                },
                {
                  name: 'yapeTitular',
                  type: 'text',
                  label: 'Titular del Yape',
                  admin: { width: '50%' },
                },
              ],
            },
            { name: 'yapeQR', type: 'upload', relationTo: 'media', label: 'QR de Yape' },
            {
              type: 'row',
              fields: [
                { name: 'banco', type: 'text', label: 'Banco', admin: { width: '50%' } },
                {
                  name: 'bancoTitular',
                  type: 'text',
                  label: 'Titular de la cuenta',
                  admin: { width: '50%' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'cuenta', type: 'text', label: 'Numero de cuenta', admin: { width: '50%' } },
                { name: 'cci', type: 'text', label: 'CCI (interbancaria)', admin: { width: '50%' } },
              ],
            },
          ],
        },
        {
          label: 'Empresa',
          fields: [
            {
              name: 'razonSocial',
              type: 'text',
              defaultValue: 'Smart Craft S.A.C.',
              label: 'Razon social',
            },
            { name: 'ruc', type: 'text', label: 'RUC' },
            { name: 'direccionFiscal', type: 'textarea', label: 'Direccion fiscal' },
          ],
        },
      ],
    },
  ],
}
