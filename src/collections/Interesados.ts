import type { CollectionConfig } from 'payload'
import { soloStaff, soloSuperadmin } from '@/access'
import { revalidar } from '@/lib/revalidar'

/**
 * Quien levanto la mano por una pieza que todavia no existe.
 *
 * Hasta ahora, el que entraba a una pieza por encargo y no se decidia se
 * iba sin dejar rastro: ni una consulta, ni un nombre, nada. Y es la visita
 * mas valiosa del catalogo, porque ya sabe que quiere y solo le falta el
 * momento.
 *
 * Lo que esto cambia de verdad es la forma de trabajar. Hoy un personaje es
 * una venta: se prepara el modelo, se imprime, se pinta y se cobra una vez,
 * asi que el trabajo caro -- preparar el modelo -- lo paga un solo cliente.
 * Con una lista de seis personas esperando lo mismo se abre una tirada de
 * ocho numeradas: el modelo se prepara una vez y se cobra ocho. La
 * impresora, que es la capacidad que sobra, trabaja de noche; las manos,
 * que son las que faltan, solo pintan.
 *
 * Y encaja con no tener pasarela de pago, que es lo que mata este modelo en
 * otras tiendas: aqui el compromiso es un mensaje de WhatsApp, no un cargo
 * a una tarjeta. No hace falta cobrar para medir la demanda, hace falta
 * saber a quien escribirle.
 *
 * No se escribe desde el panel: entra por la accion publica de la pagina de
 * la pieza, que es la que pasa los filtros de `puerta.ts`.
 */
export const Interesados: CollectionConfig = {
  slug: 'interesados',
  labels: { singular: 'Interesado', plural: 'Lista de espera' },
  dbName: 'interesados',
  admin: {
    useAsTitle: 'whatsapp',
    defaultColumns: ['pieza', 'nombre', 'whatsapp', 'avisado', 'createdAt'],
    group: 'Ventas',
    description:
      'Gente que pidió aviso para una pieza del catálogo. Cuando se juntan varias por la misma, hay tirada.',
  },
  access: {
    read: soloStaff,
    /* Cerrado como todo lo demas: la API de Payload no acepta altas
       anonimas y la unica entrada es la accion publica, que valida. */
    create: () => false,
    update: soloStaff,
    delete: soloSuperadmin,
  },
  hooks: {
    /* El contador de la ficha de la pieza sale del numero de interesados,
       asi que al entrar uno nuevo la pagina tiene que volver a pintarse. */
    afterChange: [
      ({ doc }) => {
        const pieza = typeof doc.pieza === 'object' ? doc.pieza : null
        if (pieza?.slug) void revalidar(`/pieza/${pieza.slug}`)
      },
    ],
  },
  fields: [
    {
      name: 'pieza',
      type: 'relationship',
      relationTo: 'piezas',
      required: true,
      index: true,
      label: 'Qué pieza quiere',
    },
    {
      name: 'whatsapp',
      type: 'text',
      required: true,
      index: true,
      label: 'WhatsApp',
      admin: { description: 'Solo dígitos, como lo manda el formulario.' },
    },
    { name: 'nombre', type: 'text', label: 'Nombre' },
    {
      name: 'avisado',
      type: 'checkbox',
      defaultValue: false,
      label: 'Ya le escribí',
      admin: {
        position: 'sidebar',
        description: 'Márcalo al escribirle, o volverás a escribirle dos veces.',
      },
    },
    {
      name: 'notasInternas',
      type: 'textarea',
      label: 'Notas',
      admin: { position: 'sidebar' },
    },
  ],
  timestamps: true,
}
