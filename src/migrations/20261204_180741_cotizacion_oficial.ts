import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_cotizaciones_oficiales_estado" AS ENUM('borrador', 'enviada', 'aceptada', 'rechazada');
  CREATE TYPE "public"."enum_cotizaciones_oficiales_escala" AS ENUM('1/4', '1/6', '1/7', '1/8', '1/10', '1/12', 'otra');
  CREATE TYPE "public"."enum_cotizaciones_oficiales_base" AS ENUM('peana', 'tematica', 'escenario', 'diorama');
  CREATE TYPE "public"."enum_cotizaciones_oficiales_acabado" AS ENUM('basico', 'medio', 'premium');
  CREATE TYPE "public"."enum_cotizaciones_oficiales_envio" AS ENUM('lima', 'provincia', 'recojo');
  CREATE TABLE "cotizaciones_oficiales_lineas" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"concepto" varchar,
  	"monto" numeric
  );
  
  CREATE TABLE "cotizaciones_oficiales_incluye" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"punto" varchar NOT NULL
  );
  
  CREATE TABLE "cotizaciones_oficiales" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"estado" "enum_cotizaciones_oficiales_estado" DEFAULT 'borrador' NOT NULL,
  	"total" numeric,
  	"token" varchar,
  	"presupuesto_id" integer,
  	"solicitud_id" integer,
  	"titulo" varchar NOT NULL,
  	"cliente" varchar,
  	"cliente_whatsapp" varchar,
  	"precio_base" numeric,
  	"ajuste" numeric,
  	"descripcion" varchar,
  	"imagen_id" integer,
  	"escala" "enum_cotizaciones_oficiales_escala",
  	"altura_cm" numeric,
  	"personajes" numeric DEFAULT 1,
  	"cantidad" numeric DEFAULT 1,
  	"base" "enum_cotizaciones_oficiales_base",
  	"acabado" "enum_cotizaciones_oficiales_acabado",
  	"piezas_intercambiables" numeric DEFAULT 0,
  	"semanas" numeric DEFAULT 4,
  	"envio" "enum_cotizaciones_oficiales_envio",
  	"subtotal" numeric,
  	"igv" numeric,
  	"pct_igv" numeric,
  	"precio_unitario" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "pedidos" ADD COLUMN "cotizacion_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "cotizaciones_oficiales_id" integer;
  ALTER TABLE "cotizaciones_oficiales_lineas" ADD CONSTRAINT "cotizaciones_oficiales_lineas_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."cotizaciones_oficiales"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cotizaciones_oficiales_incluye" ADD CONSTRAINT "cotizaciones_oficiales_incluye_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."cotizaciones_oficiales"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cotizaciones_oficiales" ADD CONSTRAINT "cotizaciones_oficiales_presupuesto_id_presupuestos_id_fk" FOREIGN KEY ("presupuesto_id") REFERENCES "public"."presupuestos"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cotizaciones_oficiales" ADD CONSTRAINT "cotizaciones_oficiales_solicitud_id_cotizaciones_id_fk" FOREIGN KEY ("solicitud_id") REFERENCES "public"."cotizaciones"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cotizaciones_oficiales" ADD CONSTRAINT "cotizaciones_oficiales_imagen_id_media_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "cotizaciones_oficiales_lineas_order_idx" ON "cotizaciones_oficiales_lineas" USING btree ("_order");
  CREATE INDEX "cotizaciones_oficiales_lineas_parent_id_idx" ON "cotizaciones_oficiales_lineas" USING btree ("_parent_id");
  CREATE INDEX "cotizaciones_oficiales_incluye_order_idx" ON "cotizaciones_oficiales_incluye" USING btree ("_order");
  CREATE INDEX "cotizaciones_oficiales_incluye_parent_id_idx" ON "cotizaciones_oficiales_incluye" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "cotizaciones_oficiales_token_idx" ON "cotizaciones_oficiales" USING btree ("token");
  CREATE INDEX "cotizaciones_oficiales_presupuesto_idx" ON "cotizaciones_oficiales" USING btree ("presupuesto_id");
  CREATE INDEX "cotizaciones_oficiales_solicitud_idx" ON "cotizaciones_oficiales" USING btree ("solicitud_id");
  CREATE INDEX "cotizaciones_oficiales_imagen_idx" ON "cotizaciones_oficiales" USING btree ("imagen_id");
  CREATE INDEX "cotizaciones_oficiales_updated_at_idx" ON "cotizaciones_oficiales" USING btree ("updated_at");
  CREATE INDEX "cotizaciones_oficiales_created_at_idx" ON "cotizaciones_oficiales" USING btree ("created_at");
  ALTER TABLE "pedidos" ADD CONSTRAINT "pedidos_cotizacion_id_cotizaciones_oficiales_id_fk" FOREIGN KEY ("cotizacion_id") REFERENCES "public"."cotizaciones_oficiales"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_cotizaciones_fk" FOREIGN KEY ("cotizaciones_oficiales_id") REFERENCES "public"."cotizaciones_oficiales"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "pedidos_cotizacion_idx" ON "pedidos" USING btree ("cotizacion_id");
  CREATE INDEX "payload_locked_documents_rels_cotizaciones_oficiales_id_idx" ON "payload_locked_documents_rels" USING btree ("cotizaciones_oficiales_id");
  ALTER TABLE "presupuestos" DROP COLUMN "ajuste";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "cotizaciones_oficiales_lineas" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "cotizaciones_oficiales_incluye" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "cotizaciones_oficiales" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "cotizaciones_oficiales_lineas" CASCADE;
  DROP TABLE "cotizaciones_oficiales_incluye" CASCADE;
  DROP TABLE "cotizaciones_oficiales" CASCADE;
  ALTER TABLE "pedidos" DROP CONSTRAINT "pedidos_cotizacion_id_cotizaciones_oficiales_id_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_cotizaciones_fk";
  
  DROP INDEX "pedidos_cotizacion_idx";
  DROP INDEX "payload_locked_documents_rels_cotizaciones_oficiales_id_idx";
  ALTER TABLE "presupuestos" ADD COLUMN "ajuste" numeric;
  ALTER TABLE "pedidos" DROP COLUMN "cotizacion_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "cotizaciones_oficiales_id";
  DROP TYPE "public"."enum_cotizaciones_oficiales_estado";
  DROP TYPE "public"."enum_cotizaciones_oficiales_escala";
  DROP TYPE "public"."enum_cotizaciones_oficiales_base";
  DROP TYPE "public"."enum_cotizaciones_oficiales_acabado";
  DROP TYPE "public"."enum_cotizaciones_oficiales_envio";`)
}
