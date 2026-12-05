import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_cotizaciones_base" AS ENUM('peana', 'tematica', 'escenario', 'diorama');
  CREATE TYPE "public"."enum_cotizaciones_acabado" AS ENUM('basico', 'medio', 'premium');
  CREATE TYPE "public"."enum_cotizaciones_envio" AS ENUM('lima', 'provincia', 'recojo');
  ALTER TABLE "cotizaciones" ADD COLUMN "personajes" numeric;
  ALTER TABLE "cotizaciones" ADD COLUMN "altura_cm" numeric;
  ALTER TABLE "cotizaciones" ADD COLUMN "piezas_intercambiables" numeric;
  ALTER TABLE "cotizaciones" ADD COLUMN "base" "enum_cotizaciones_base";
  ALTER TABLE "cotizaciones" ADD COLUMN "acabado" "enum_cotizaciones_acabado";
  ALTER TABLE "cotizaciones" ADD COLUMN "envio" "enum_cotizaciones_envio";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "cotizaciones" DROP COLUMN "personajes";
  ALTER TABLE "cotizaciones" DROP COLUMN "altura_cm";
  ALTER TABLE "cotizaciones" DROP COLUMN "piezas_intercambiables";
  ALTER TABLE "cotizaciones" DROP COLUMN "base";
  ALTER TABLE "cotizaciones" DROP COLUMN "acabado";
  ALTER TABLE "cotizaciones" DROP COLUMN "envio";
  DROP TYPE "public"."enum_cotizaciones_base";
  DROP TYPE "public"."enum_cotizaciones_acabado";
  DROP TYPE "public"."enum_cotizaciones_envio";`)
}
