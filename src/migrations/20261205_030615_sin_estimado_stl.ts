import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "cotizaciones" DROP COLUMN "estimado_archivo_nombre";
  ALTER TABLE "cotizaciones" DROP COLUMN "estimado_volumen_cm3";
  ALTER TABLE "cotizaciones" DROP COLUMN "estimado_altura_cm";
  ALTER TABLE "cotizaciones" DROP COLUMN "estimado_precio_estimado";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "cotizaciones" ADD COLUMN "estimado_archivo_nombre" varchar;
  ALTER TABLE "cotizaciones" ADD COLUMN "estimado_volumen_cm3" numeric;
  ALTER TABLE "cotizaciones" ADD COLUMN "estimado_altura_cm" numeric;
  ALTER TABLE "cotizaciones" ADD COLUMN "estimado_precio_estimado" numeric;`)
}
