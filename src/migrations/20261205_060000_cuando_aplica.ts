import { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'

/**
 * Etiqueta los puntos de "que incluye" con cuando aplican.
 *
 * Los que ya estaban guardados no tienen la condicion, asi que saldrian
 * siempre: a quien trae su figura ya impresa se le seguiria prometiendo
 * imprimirsela. Se deduce del texto, que son los seis de siempre.
 *
 * Lo que no encaje se queda en "siempre", que es lo que hacia hasta
 * ahora: ante la duda, no quitar nada de lo que ya se prometia.
 */
const deducir = (texto: string): 'siempre' | 'impresion' | 'pintado' => {
  const t = texto.toLowerCase()
  if (/pintad|pintura/.test(t)) return 'pintado'
  if (/impres|modelo|lijad|curad|limpieza|soporte/.test(t)) return 'impresion'
  return 'siempre'
}

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const costos = await payload.findGlobal({ slug: 'costos', req })
  const puntos = costos.incluye ?? []
  if (puntos.length === 0) return

  /*
   * La columna se acaba de crear con 'siempre' por defecto, asi que todo
   * lo que valga 'siempre' es el valor por defecto y no una decision de
   * nadie: no hay nada que pisar. Esta migracion solo tiene sentido
   * inmediatamente despues de la que crea la columna.
   */
  await payload.updateGlobal({
    slug: 'costos',
    req,
    data: {
      incluye: puntos.map((p) => ({
        punto: p.punto,
        cuando: p.cuando && p.cuando !== 'siempre' ? p.cuando : deducir(p.punto ?? ''),
      })),
    },
  })
}

export async function down({ payload, req }: MigrateDownArgs): Promise<void> {
  const costos = await payload.findGlobal({ slug: 'costos', req })
  await payload.updateGlobal({
    slug: 'costos',
    req,
    data: {
      incluye: (costos.incluye ?? []).map((p) => ({ punto: p.punto, cuando: 'siempre' as const })),
    },
  })
}
