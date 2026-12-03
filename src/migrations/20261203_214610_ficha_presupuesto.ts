import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_presupuestos_extras" AS ENUM('led', 'placa');
  CREATE TYPE "public"."enum_presupuestos_escala" AS ENUM('1/10', '1/8', '1/6', '1/4', 'otra');
  CREATE TYPE "public"."enum_presupuestos_base" AS ENUM('peana', 'tematica', 'escenario', 'diorama');
  CREATE TYPE "public"."enum_presupuestos_acabado" AS ENUM('basico', 'medio', 'premium');
  CREATE TYPE "public"."enum_presupuestos_envio" AS ENUM('lima', 'provincia', 'recojo');
  CREATE TABLE "presupuestos_extras" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_presupuestos_extras",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "presupuestos_lineas_cliente" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"concepto" varchar,
  	"monto" numeric
  );
  
  ALTER TABLE "presupuestos" ADD COLUMN "escala" "enum_presupuestos_escala";
  ALTER TABLE "presupuestos" ADD COLUMN "personajes" numeric DEFAULT 1;
  ALTER TABLE "presupuestos" ADD COLUMN "altura_cm" numeric;
  ALTER TABLE "presupuestos" ADD COLUMN "base" "enum_presupuestos_base";
  ALTER TABLE "presupuestos" ADD COLUMN "acabado" "enum_presupuestos_acabado";
  ALTER TABLE "presupuestos" ADD COLUMN "piezas_intercambiables" numeric DEFAULT 0;
  ALTER TABLE "presupuestos" ADD COLUMN "envio" "enum_presupuestos_envio" DEFAULT 'lima';
  ALTER TABLE "presupuestos" ADD COLUMN "base_imponible" numeric;
  ALTER TABLE "presupuestos_extras" ADD CONSTRAINT "presupuestos_extras_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."presupuestos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "presupuestos_lineas_cliente" ADD CONSTRAINT "presupuestos_lineas_cliente_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."presupuestos"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "presupuestos_extras_order_idx" ON "presupuestos_extras" USING btree ("order");
  CREATE INDEX "presupuestos_extras_parent_idx" ON "presupuestos_extras" USING btree ("parent_id");
  CREATE INDEX "presupuestos_lineas_cliente_order_idx" ON "presupuestos_lineas_cliente" USING btree ("_order");
  CREATE INDEX "presupuestos_lineas_cliente_parent_id_idx" ON "presupuestos_lineas_cliente" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "presupuestos_extras" CASCADE;
  DROP TABLE "presupuestos_lineas_cliente" CASCADE;
  ALTER TABLE "presupuestos" DROP COLUMN "escala";
  ALTER TABLE "presupuestos" DROP COLUMN "personajes";
  ALTER TABLE "presupuestos" DROP COLUMN "altura_cm";
  ALTER TABLE "presupuestos" DROP COLUMN "base";
  ALTER TABLE "presupuestos" DROP COLUMN "acabado";
  ALTER TABLE "presupuestos" DROP COLUMN "piezas_intercambiables";
  ALTER TABLE "presupuestos" DROP COLUMN "envio";
  ALTER TABLE "presupuestos" DROP COLUMN "base_imponible";
  DROP TYPE "public"."enum_presupuestos_extras";
  DROP TYPE "public"."enum_presupuestos_escala";
  DROP TYPE "public"."enum_presupuestos_base";
  DROP TYPE "public"."enum_presupuestos_acabado";
  DROP TYPE "public"."enum_presupuestos_envio";`)
}
