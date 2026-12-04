import type { GlobalConfig } from 'payload'
import { publico, soloStaff } from '@/access'
import { revalidarSitio } from '@/lib/revalidar'

/**
 * El cartel que salta al entrar a la web: una promoción, una feria, un aviso
 * de que el taller cierra por vacaciones. Lo prende y lo apaga el admin sin
 * tocar código, y se guarda en el navegador de quien ya lo cerró para no
 * volverle a saltar en cada página.
 */
export const Aviso: GlobalConfig = {
  slug: 'aviso',
  label: 'Aviso emergente',
  admin: {
    group: 'Sistema',
    description: 'El cartel que aparece al entrar a la web. Si lo apagas, no sale nada.',
  },
  access: { read: publico, update: soloStaff },
  // El cartel sale en todas las paginas: apagarlo tiene que apagarlo en todas.
  hooks: { afterChange: [() => void revalidarSitio()] },
  fields: [
    {
      name: 'activo',
      type: 'checkbox',
      defaultValue: false,
      label: 'Mostrar el aviso',
      admin: { description: 'Apagado no sale nada. Es lo primero que ve el cliente: usalo poco.' },
    },
    {
      name: 'version',
      type: 'text',
      required: true,
      defaultValue: 'aviso-1',
      label: 'Version del aviso',
      admin: {
        description:
          'Cambialo (aviso-2, navidad-2026...) cuando pongas un aviso nuevo: a quien ya cerro el anterior le volvera a salir este.',
      },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'titulo',
          type: 'text',
          required: true,
          defaultValue: 'Tenemos algo que contarte',
          label: 'Titulo',
          admin: { width: '60%' },
        },
        {
          name: 'etiqueta',
          type: 'text',
          label: 'Etiqueta chica',
          admin: { width: '40%', description: 'Ej. Oferta, Feria, Aviso. Opcional.' },
        },
      ],
    },
    {
      name: 'mensaje',
      type: 'textarea',
      required: true,
      defaultValue: 'Escribe aqui el aviso.',
      label: 'Mensaje',
    },
    {
      name: 'pieza',
      type: 'relationship',
      relationTo: 'piezas',
      label: 'Destacar una pieza',
      admin: {
        description:
          'Para anunciar una pieza nueva. El cartel saca su foto, su precio y un boton que lleva a su ficha, sin que tengas que rellenar nada mas. Al cambiar de pieza el cartel vuelve a salirle a todo el mundo, incluso a quien ya habia cerrado el anterior.',
      },
    },
    {
      name: 'imagen',
      type: 'upload',
      relationTo: 'media',
      label: 'Imagen (opcional)',
      admin: {
        description:
          'Horizontal, 1200 x 630. Sale arriba del texto. Si destacas una pieza y dejas esto vacio, se usa la foto de la pieza.',
      },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'botonTexto',
          type: 'text',
          label: 'Texto del boton',
          admin: {
            width: '50%',
            description: 'Vacio = solo el boton de cerrar, o "Ver la pieza" si destacas una.',
          },
        },
        {
          name: 'botonEnlace',
          type: 'text',
          label: 'Enlace del boton',
          admin: {
            width: '50%',
            description: 'Ej. /catalogo?filtro=oferta. Con una pieza destacada se rellena solo.',
          },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'donde',
          type: 'select',
          required: true,
          defaultValue: 'portada',
          label: 'Donde sale',
          admin: { width: '50%' },
          options: [
            { label: 'Solo en la portada', value: 'portada' },
            { label: 'En todas las paginas', value: 'todas' },
          ],
        },
        {
          name: 'retrasoSeg',
          type: 'number',
          required: true,
          defaultValue: 3,
          min: 0,
          max: 30,
          label: 'Retraso (segundos)',
          admin: {
            width: '50%',
            description: 'Cuanto espera antes de salir. Tres segundos deja leer la portada primero.',
          },
        },
      ],
    },
  ],
}
