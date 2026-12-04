import type { GlobalConfig } from 'payload'
import { soloStaff } from '@/access'

/**
 * El calculador de escalas: una herramienta, no un dato.
 *
 * Lo unico que se guarda es la lista de escalas que te interesan, porque
 * son casi siempre las mismas y no tiene sentido teclearlas cada vez. Las
 * cuentas viven en src/lib/escalas.ts y no tocan la base.
 */
export const Escalas: GlobalConfig = {
  slug: 'escalas',
  label: 'Calculador de escalas',
  admin: {
    group: 'Utilitarios',
    description:
      'Cuanto mide la figura en cada escala, y a que porcentaje escalar en el laminador un STL que ya tienes para llegar a otra.',
  },
  access: { read: soloStaff, update: soloStaff },
  fields: [
    {
      name: 'calculadora',
      type: 'ui',
      admin: { components: { Field: '@/components/admin/CalculadoraEscalas#CalculadoraEscalas' } },
    },
    {
      name: 'escalas',
      type: 'text',
      required: true,
      defaultValue: '4, 6, 7, 8, 10, 12',
      label: 'Escalas que usas',
      admin: {
        description:
          'Separadas por comas. Se puede escribir 6 o 1:6, da igual. Se ordenan solas y las repetidas no salen dos veces.',
      },
    },
  ],
}
