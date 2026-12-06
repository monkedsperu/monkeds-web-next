import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "piezas" ALTER COLUMN "stock" SET DEFAULT 1;
  ALTER TABLE "_piezas_v" ALTER COLUMN "version_stock" SET DEFAULT 1;
  ALTER TABLE "modelos" ADD COLUMN "precio_antes" numeric;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "piezas" ALTER COLUMN "stock" SET DEFAULT 0;
  ALTER TABLE "_piezas_v" ALTER COLUMN "version_stock" SET DEFAULT 0;
  ALTER TABLE "modelos" DROP COLUMN "precio_antes";`)
}
