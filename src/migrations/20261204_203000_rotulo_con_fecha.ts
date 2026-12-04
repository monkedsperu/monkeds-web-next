import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Los rotulos de las peticiones salieron sin fecha.
 *
 * Con tres "Edgar Medina" en un desplegable, el nombre y el servicio no
 * los separan: hace falta algo que cambie entre uno y otro. Las nuevas ya
 * la llevan; esto arregla las que se rellenaron en la migracion anterior.
 *
 * Se recomputa entero en vez de añadirla al final: asi la migracion vale
 * igual si alguna fila se quedo a medias.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    UPDATE "cotizaciones" SET "etiqueta" = concat_ws(' · ',
      nullif("contacto_nombre", ''),
      nullif("servicio"::text, ''),
      to_char("created_at", 'DD/MM/YYYY'));`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    UPDATE "cotizaciones" SET "etiqueta" = concat_ws(' · ',
      nullif("contacto_nombre", ''),
      nullif("servicio"::text, ''));`)
}
