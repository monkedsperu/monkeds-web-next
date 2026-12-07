import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "cotizaciones" ADD COLUMN "origen" varchar;
  ALTER TABLE "cotizaciones_oficiales" ADD COLUMN "aceptada_el" timestamp(3) with time zone;
  ALTER TABLE "configuracion" ADD COLUMN "menu_seguimiento" boolean DEFAULT true;
  CREATE INDEX "presupuestos_token_idx" ON "presupuestos" USING btree ("token");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "presupuestos_token_idx";
  ALTER TABLE "cotizaciones" DROP COLUMN "origen";
  ALTER TABLE "cotizaciones_oficiales" DROP COLUMN "aceptada_el";
  ALTER TABLE "configuracion" DROP COLUMN "menu_seguimiento";`)
}
