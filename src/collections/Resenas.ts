import type { CollectionConfig } from 'payload'
import { publico, soloStaff, soloSuperadmin } from '@/access'
import { revalidar } from '@/lib/revalidar'

/**
 * Lo que dice quien ya recibio su pieza.
 *
 * Vendes una compra de confianza de varios cientos de soles, por
 * WhatsApp, desde un taller que el cliente no conoce, en un pais donde a
 * la gente la han estafado asi. La web tiene "Tambien hicimos" -- tus
 * fotos, tu palabra -- y ni una sola voz de un cliente.
 *
 * La reseña no se escribe desde un formulario abierto: se escribe desde
 * el enlace de seguimiento de un pedido entregado, que solo tiene quien
 * compro. Por eso lleva el pedido pegado y no se puede inventar una sin
 * tener un codigo valido de un pedido que exista y este entregado.
 *
 * Y nace sin publicar. Tu la lees y la publicas: ni una reseña falsa ni
 * un desahogo a las dos de la mañana salen a la web sin que lo veas.
 */
export const Resenas: CollectionConfig = {
  slug: 'resenas',
  labels: { singular: 'Reseña', plural: 'Reseñas' },
  dbName: 'resenas',
  admin: {
    group: 'Ventas',
    useAsTitle: 'cliente',
    defaultColumns: ['cliente', 'estrellas', 'publicada', 'createdAt'],
    description:
      'Las escribe el cliente desde su enlace de seguimiento, cuando el pedido esta entregado. Nacen sin publicar: las lees y marcas "Publicada" para que salgan en la web.',
  },
  access: {
    /* Lectura publica para que la portada las pueda pintar. La pagina
       filtra por `publicada`, y los campos que no son del cliente no
       estan aqui: no hay nada privado que se escape. */
    read: publico,
    // Las crea la accion del seguimiento con overrideAccess, nunca la API.
    create: () => false,
    update: soloStaff,
    delete: soloSuperadmin,
  },
  hooks: {
    // La portada las pinta y es estatica: sin esto, publicar una reseña
    // no se ve hasta la siguiente compilacion.
    afterChange: [() => void revalidar('/')],
    afterDelete: [() => void revalidar('/')],
  },
  fields: [
    {
      name: 'cliente',
      type: 'text',
      required: true,
      label: 'Quien la escribio',
    },
    {
      name: 'estrellas',
      type: 'number',
      required: true,
      min: 1,
      max: 5,
      label: 'Estrellas',
      admin: { position: 'sidebar' },
    },
    {
      name: 'publicada',
      type: 'checkbox',
      defaultValue: false,
      label: 'Publicada',
      admin: {
        position: 'sidebar',
        description: 'Mientras este apagado no sale en la web.',
      },
    },
    {
      name: 'texto',
      type: 'textarea',
      label: 'Lo que escribio',
      admin: {
        description:
          'Puedes corregir una falta o recortar, no cambiarle el sentido: es su palabra, no tu copy.',
      },
    },
    {
      name: 'respuesta',
      type: 'textarea',
      label: 'Tu respuesta',
      admin: {
        description:
          'Opcional, y sale debajo de la suya. Contestar bien a una reseña tibia vende mas que diez de cinco estrellas.',
      },
    },
    {
      name: 'queEncargo',
      type: 'text',
      label: 'Que encargo',
      admin: {
        readOnly: true,
        description: 'Copiado del pedido. Sale debajo del nombre, como contexto.',
      },
    },
    {
      name: 'pedido',
      type: 'relationship',
      relationTo: 'pedidos',
      label: 'Pedido',
      admin: {
        position: 'sidebar',
        readOnly: true,
        description: 'De que pedido salio. Es lo que hace que no se pueda inventar.',
      },
    },
  ],
}
