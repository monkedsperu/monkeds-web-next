import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pedidos" ALTER COLUMN "cliente_nombre" DROP NOT NULL;
  ALTER TABLE "pedidos" ALTER COLUMN "cliente_whatsapp" DROP NOT NULL;
  ALTER TABLE "presupuestos" ADD COLUMN "ajuste" numeric;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pedidos" ALTER COLUMN "cliente_nombre" SET NOT NULL;
  ALTER TABLE "pedidos" ALTER COLUMN "cliente_whatsapp" SET NOT NULL;
  ALTER TABLE "presupuestos" DROP COLUMN "ajuste";`)
}
