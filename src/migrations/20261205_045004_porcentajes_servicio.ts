import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "precios" ADD COLUMN "pct_solo_impresion" numeric DEFAULT 45;
  ALTER TABLE "precios" ADD COLUMN "pct_solo_pintado" numeric DEFAULT 55;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "precios" DROP COLUMN "pct_solo_impresion";
  ALTER TABLE "precios" DROP COLUMN "pct_solo_pintado";`)
}
