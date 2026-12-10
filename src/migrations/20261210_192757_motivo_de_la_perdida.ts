import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_cotizaciones_oficiales_motivo" AS ENUM('precio', 'plazo', 'no_respondio', 'otro_taller', 'preguntando', 'otro');
  ALTER TABLE "cotizaciones_oficiales" ADD COLUMN "motivo" "enum_cotizaciones_oficiales_motivo";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "cotizaciones_oficiales" DROP COLUMN "motivo";
  DROP TYPE "public"."enum_cotizaciones_oficiales_motivo";`)
}
