import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "cotizaciones_oficiales" ALTER COLUMN "titulo" DROP NOT NULL;
  ALTER TABLE "pedidos" ADD COLUMN "semanas" numeric;
  ALTER TABLE "pedidos" ADD COLUMN "fecha_entrega" timestamp(3) with time zone;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "cotizaciones_oficiales" ALTER COLUMN "titulo" SET NOT NULL;
  ALTER TABLE "pedidos" DROP COLUMN "semanas";
  ALTER TABLE "pedidos" DROP COLUMN "fecha_entrega";`)
}
