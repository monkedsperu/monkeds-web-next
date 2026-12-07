import type { GlobalConfig } from 'payload'
import { publico, soloStaff } from '@/access'
import { revalidarSitio } from '@/lib/revalidar'

export const Configuracion: GlobalConfig = {
  slug: 'configuracion',
  label: 'Configuracion del sitio',
  admin: { group: 'Sistema' },
  access: { read: publico, update: soloStaff },
  // El telefono, las redes y los datos de pago salen en todas las paginas.
  hooks: { afterChange: [() => void revalidarSitio()] },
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
              label: 'Foto del taller (vertical)',
              admin: {
                description:
                  'Sale sola y grande en "Quiénes somos", en formato vertical (3:4). La mesa de trabajo, el aerógrafo, las piezas a medio pintar: lo que demuestra que esto se hace a mano.',
              },
            },
          ],
        },
        {
          label: 'Menú',
          description:
            'Qué secciones salen en el menú de arriba y en el pie. Apagar una no borra la página: deja de enlazarse, pero quien tenga la dirección sigue entrando.',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'menuServicios',
                  type: 'checkbox',
                  defaultValue: true,
                  label: 'Servicios',
                  admin: { width: '33%' },
                },
                {
                  name: 'menuCatalogo',
                  type: 'checkbox',
                  defaultValue: true,
                  label: 'Catálogo',
                  admin: { width: '33%' },
                },
                {
                  name: 'menuModelos',
                  type: 'checkbox',
                  defaultValue: true,
                  label: 'Modelos 3D',
                  admin: { width: '33%' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'menuCotizar',
                  type: 'checkbox',
                  defaultValue: true,
                  label: 'Arma tu pedido',
                  admin: { width: '33%' },
                },
                {
                  name: 'menuNosotros',
                  type: 'checkbox',
                  defaultValue: true,
                  label: 'Nosotros',
                  admin: { width: '33%' },
                },
                {
                  name: 'menuSeguimiento',
                  type: 'checkbox',
                  defaultValue: true,
                  label: 'Ver mi pedido',
                  admin: {
                    width: '33%',
                    description:
                      'La pagina donde el cliente escribe su codigo para ver como va su pieza. Si la apagas, el enlace que ya le mandaste por WhatsApp sigue funcionando: lo que desaparece es el menu.',
                  },
                },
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
          label: 'Taller',
          description:
            'Cuantas horas caben de verdad en una semana. Con esto la agenda del tablero sabe si lo que ya prometiste cabe, y que fecha puedes prometer sin mentir.',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'horasManoSemana',
                  type: 'number',
                  defaultValue: 25,
                  min: 1,
                  label: 'Tus horas por semana',
                  admin: {
                    width: '50%',
                    description:
                      'Las que puedes dedicar de verdad a producir: lijar, imprimar, pintar, empacar. No las de la semana laboral: las que quedan despues de responder WhatsApps, comprar material y vivir.',
                  },
                },
                {
                  name: 'horasMaquinaSemana',
                  type: 'number',
                  defaultValue: 100,
                  min: 1,
                  label: 'Horas de impresora por semana',
                  admin: {
                    width: '50%',
                    description:
                      'Cuello de botella aparte: la impresora trabaja de noche sin ti. Si tienes dos, suma las dos.',
                  },
                },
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
