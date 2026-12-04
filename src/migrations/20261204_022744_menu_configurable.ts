import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "configuracion" ADD COLUMN "menu_servicios" boolean DEFAULT true;
  ALTER TABLE "configuracion" ADD COLUMN "menu_catalogo" boolean DEFAULT true;
  ALTER TABLE "configuracion" ADD COLUMN "menu_modelos" boolean DEFAULT true;
  ALTER TABLE "configuracion" ADD COLUMN "menu_cotizar" boolean DEFAULT true;
  ALTER TABLE "configuracion" ADD COLUMN "menu_nosotros" boolean DEFAULT true;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "configuracion" DROP COLUMN "menu_servicios";
  ALTER TABLE "configuracion" DROP COLUMN "menu_catalogo";
  ALTER TABLE "configuracion" DROP COLUMN "menu_modelos";
  ALTER TABLE "configuracion" DROP COLUMN "menu_cotizar";
  ALTER TABLE "configuracion" DROP COLUMN "menu_nosotros";`)
}
