import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_presupuestos_estado" AS ENUM('borrador', 'enviado', 'aceptado', 'rechazado');
  CREATE TYPE "public"."enum_presupuestos_tamano" AS ENUM('chica', 'mediana', 'grande');
  CREATE TABLE "presupuestos_desglose" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"concepto" varchar,
  	"monto" numeric
  );
  
  CREATE TABLE "presupuestos_incluye" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"punto" varchar NOT NULL
  );
  
  CREATE TABLE "presupuestos" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"titulo" varchar NOT NULL,
  	"estado" "enum_presupuestos_estado" DEFAULT 'borrador' NOT NULL,
  	"cliente" varchar,
  	"cliente_whatsapp" varchar,
  	"cotizacion_id" integer,
  	"tamano" "enum_presupuestos_tamano" DEFAULT 'chica' NOT NULL,
  	"cantidad" numeric DEFAULT 1 NOT NULL,
  	"gramos_resina" numeric DEFAULT 0,
  	"horas_resina" numeric DEFAULT 0,
  	"gramos_filamento" numeric DEFAULT 0,
  	"horas_filamento" numeric DEFAULT 0,
  	"horas_trabajo" numeric DEFAULT 0,
  	"mezcla_resina" numeric,
  	"mezcla_filamento" numeric,
  	"subtotal" numeric,
  	"utilidad" numeric,
  	"valor_neto" numeric,
  	"igv" numeric,
  	"renta" numeric,
  	"precio_calculado" numeric,
  	"precio_manual" numeric,
  	"precio_unitario" numeric,
  	"precio_final" numeric,
  	"descripcion" varchar,
  	"semanas" numeric DEFAULT 4,
  	"imagen_id" integer,
  	"token" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "costos_incluye" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"punto" varchar NOT NULL
  );
  
  CREATE TABLE "costos" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"tipo_cambio" numeric DEFAULT 3.5 NOT NULL,
  	"resina_precio_kg_usd" numeric DEFAULT 20 NOT NULL,
  	"resina_depreciacion_hora" numeric DEFAULT 1 NOT NULL,
  	"resina_electricidad_hora" numeric DEFAULT 0.3 NOT NULL,
  	"filamento_precio_kg_usd" numeric DEFAULT 20 NOT NULL,
  	"filamento_depreciacion_hora" numeric DEFAULT 0.6 NOT NULL,
  	"filamento_electricidad_hora" numeric DEFAULT 0.25 NOT NULL,
  	"pago_por_hora" numeric DEFAULT 10 NOT NULL,
  	"pct_tecnico" numeric DEFAULT 70 NOT NULL,
  	"insumos_taller" numeric DEFAULT 3 NOT NULL,
  	"pct_fallas" numeric DEFAULT 10 NOT NULL,
  	"pct_ganancia" numeric DEFAULT 60 NOT NULL,
  	"por_tamano_chica_pinturas" numeric DEFAULT 5 NOT NULL,
  	"por_tamano_chica_packaging" numeric DEFAULT 3 NOT NULL,
  	"por_tamano_mediana_pinturas" numeric DEFAULT 10 NOT NULL,
  	"por_tamano_mediana_packaging" numeric DEFAULT 6 NOT NULL,
  	"por_tamano_grande_pinturas" numeric DEFAULT 18 NOT NULL,
  	"por_tamano_grande_packaging" numeric DEFAULT 10 NOT NULL,
  	"pct_igv" numeric DEFAULT 18 NOT NULL,
  	"pct_renta" numeric DEFAULT 1.5 NOT NULL,
  	"validez_dias" numeric DEFAULT 15 NOT NULL,
  	"condiciones" varchar DEFAULT 'Adelanto del 50% para empezar. El saldo contra entrega, antes del envío.
  Pagos por Yape o transferencia bancaria. Emitimos boleta o factura.',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "presupuestos_id" integer;
  ALTER TABLE "presupuestos_desglose" ADD CONSTRAINT "presupuestos_desglose_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."presupuestos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "presupuestos_incluye" ADD CONSTRAINT "presupuestos_incluye_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."presupuestos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "presupuestos" ADD CONSTRAINT "presupuestos_cotizacion_id_cotizaciones_id_fk" FOREIGN KEY ("cotizacion_id") REFERENCES "public"."cotizaciones"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "presupuestos" ADD CONSTRAINT "presupuestos_imagen_id_media_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "costos_incluye" ADD CONSTRAINT "costos_incluye_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."costos"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "presupuestos_desglose_order_idx" ON "presupuestos_desglose" USING btree ("_order");
  CREATE INDEX "presupuestos_desglose_parent_id_idx" ON "presupuestos_desglose" USING btree ("_parent_id");
  CREATE INDEX "presupuestos_incluye_order_idx" ON "presupuestos_incluye" USING btree ("_order");
  CREATE INDEX "presupuestos_incluye_parent_id_idx" ON "presupuestos_incluye" USING btree ("_parent_id");
  CREATE INDEX "presupuestos_cotizacion_idx" ON "presupuestos" USING btree ("cotizacion_id");
  CREATE INDEX "presupuestos_imagen_idx" ON "presupuestos" USING btree ("imagen_id");
  CREATE INDEX "presupuestos_updated_at_idx" ON "presupuestos" USING btree ("updated_at");
  CREATE INDEX "presupuestos_created_at_idx" ON "presupuestos" USING btree ("created_at");
  CREATE INDEX "costos_incluye_order_idx" ON "costos_incluye" USING btree ("_order");
  CREATE INDEX "costos_incluye_parent_id_idx" ON "costos_incluye" USING btree ("_parent_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_presupuestos_fk" FOREIGN KEY ("presupuestos_id") REFERENCES "public"."presupuestos"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_presupuestos_id_idx" ON "payload_locked_documents_rels" USING btree ("presupuestos_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "presupuestos_desglose" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "presupuestos_incluye" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "presupuestos" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "costos_incluye" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "costos" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "presupuestos_desglose" CASCADE;
  DROP TABLE "presupuestos_incluye" CASCADE;
  DROP TABLE "presupuestos" CASCADE;
  DROP TABLE "costos_incluye" CASCADE;
  DROP TABLE "costos" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_presupuestos_fk";
  
  DROP INDEX "payload_locked_documents_rels_presupuestos_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "presupuestos_id";
  DROP TYPE "public"."enum_presupuestos_estado";
  DROP TYPE "public"."enum_presupuestos_tamano";`)
}
