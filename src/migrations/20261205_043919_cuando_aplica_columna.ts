import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_presupuestos_trabajo" AS ENUM('completo', 'impresion', 'pintado');
  CREATE TYPE "public"."enum_costos_incluye_cuando" AS ENUM('siempre', 'impresion', 'pintado');
  ALTER TABLE "presupuestos" ADD COLUMN "trabajo" "enum_presupuestos_trabajo" DEFAULT 'completo' NOT NULL;
  ALTER TABLE "costos_incluye" ADD COLUMN "cuando" "enum_costos_incluye_cuando" DEFAULT 'siempre' NOT NULL;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "presupuestos" DROP COLUMN "trabajo";
  ALTER TABLE "costos_incluye" DROP COLUMN "cuando";
  DROP TYPE "public"."enum_presupuestos_trabajo";
  DROP TYPE "public"."enum_costos_incluye_cuando";`)
}
