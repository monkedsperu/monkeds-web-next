import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "resenas" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"cliente" varchar NOT NULL,
  	"estrellas" numeric NOT NULL,
  	"publicada" boolean DEFAULT false,
  	"texto" varchar,
  	"respuesta" varchar,
  	"que_encargo" varchar,
  	"pedido_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "resenas_id" integer;
  ALTER TABLE "configuracion" ADD COLUMN "horas_mano_semana" numeric DEFAULT 25;
  ALTER TABLE "configuracion" ADD COLUMN "horas_maquina_semana" numeric DEFAULT 100;
  ALTER TABLE "resenas" ADD CONSTRAINT "resenas_pedido_id_pedidos_id_fk" FOREIGN KEY ("pedido_id") REFERENCES "public"."pedidos"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "resenas_pedido_idx" ON "resenas" USING btree ("pedido_id");
  CREATE INDEX "resenas_updated_at_idx" ON "resenas" USING btree ("updated_at");
  CREATE INDEX "resenas_created_at_idx" ON "resenas" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_resenas_fk" FOREIGN KEY ("resenas_id") REFERENCES "public"."resenas"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_resenas_id_idx" ON "payload_locked_documents_rels" USING btree ("resenas_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "resenas" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "resenas" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_resenas_fk";
  
  DROP INDEX "payload_locked_documents_rels_resenas_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "resenas_id";
  ALTER TABLE "configuracion" DROP COLUMN "horas_mano_semana";
  ALTER TABLE "configuracion" DROP COLUMN "horas_maquina_semana";`)
}
