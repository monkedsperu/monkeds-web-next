import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "cotizaciones_oficiales" ADD COLUMN "nota" varchar;
  ALTER TABLE "cotizaciones_oficiales" ADD COLUMN "nota_visible" boolean DEFAULT true;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "cotizaciones_oficiales" DROP COLUMN "nota";
  ALTER TABLE "cotizaciones_oficiales" DROP COLUMN "nota_visible";`)
}
