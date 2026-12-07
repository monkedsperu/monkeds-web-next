import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Etiqueta los puntos de "que incluye" con cuando aplican.
 *
 * Los que ya estaban guardados no tienen la condicion, asi que saldrian
 * siempre: a quien trae su figura ya impresa se le seguiria prometiendo
 * imprimirsela. Se deduce del texto, que son los seis de siempre.
 *
 * Lo que no encaje se queda en "siempre", que es lo que hacia hasta
 * ahora: ante la duda, no quitar nada de lo que ya se prometia.
 *
 * En SQL y no con la API de Payload por el mismo motivo que la migracion
 * de `incluye_por_defecto`: la API consulta segun la configuracion de hoy
 * y se cae al reconstruir la base desde cero. Ver el comentario largo de
 * esa migracion.
 *
 * La columna se acaba de crear con 'siempre' por defecto, asi que todo lo
 * que valga 'siempre' es el valor por defecto y no la decision de nadie:
 * no hay nada que pisar.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    UPDATE "costos_incluye" SET "cuando" = CASE
        WHEN lower("punto") ~ 'pintad|pintura' THEN 'pintado'
        WHEN lower("punto") ~ 'impres|modelo|lijad|curad|limpieza|soporte' THEN 'impresion'
        ELSE 'siempre'
      END::"public"."enum_costos_incluye_cuando"
     WHERE "cuando" = 'siempre';`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    UPDATE "costos_incluye"
       SET "cuando" = 'siempre'::"public"."enum_costos_incluye_cuando";`)
}
