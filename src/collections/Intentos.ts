import type { CollectionConfig } from 'payload'
import { soloSuperadmin } from '@/access'

/**
 * Un renglón por envío a un formulario público, para poder contar cuántos
 * lleva una IP en la última hora.
 *
 * Antes el contador vivía en un Map en memoria: se borraba en cada
 * despliegue y, si alguna vez el sitio corre en más de una instancia, cada
 * una contaba por su cuenta. En Postgres sobrevive a los dos casos.
 *
 * No se escribe ni se lee desde el panel: la ruta que valida lo hace con
 * overrideAccess. Está oculta para no ensuciar el menú.
 */
export const Intentos: CollectionConfig = {
  slug: 'intentos',
  labels: { singular: 'Intento', plural: 'Intentos' },
  admin: { hidden: true },
  access: { read: soloSuperadmin, create: () => false, update: () => false, delete: () => false },
  fields: [
    {
      name: 'clave',
      type: 'text',
      required: true,
      index: true,
      label: 'Ruta e IP',
    },
  ],
}
