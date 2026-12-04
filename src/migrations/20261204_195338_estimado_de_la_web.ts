import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "cotizaciones" ADD COLUMN "estimado_desde" numeric;
  ALTER TABLE "cotizaciones" ADD COLUMN "estimado_hasta" numeric;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "cotizaciones" DROP COLUMN "estimado_desde";
  ALTER TABLE "cotizaciones" DROP COLUMN "estimado_hasta";`)
}
