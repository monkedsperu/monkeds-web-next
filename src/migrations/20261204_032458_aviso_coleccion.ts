import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_aviso_tipo" AS ENUM('descuento', 'info', 'pieza');
  ALTER TABLE "aviso" ALTER COLUMN "version" DROP DEFAULT;
  ALTER TABLE "aviso" ALTER COLUMN "version" DROP NOT NULL;
  ALTER TABLE "aviso" ALTER COLUMN "titulo" DROP DEFAULT;
  ALTER TABLE "aviso" ALTER COLUMN "mensaje" DROP DEFAULT;
  ALTER TABLE "aviso" ALTER COLUMN "updated_at" SET DEFAULT now();
  ALTER TABLE "aviso" ALTER COLUMN "updated_at" SET NOT NULL;
  ALTER TABLE "aviso" ALTER COLUMN "created_at" SET DEFAULT now();
  ALTER TABLE "aviso" ALTER COLUMN "created_at" SET NOT NULL;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "aviso_id" integer;
  ALTER TABLE "aviso" ADD COLUMN "tipo" "enum_aviso_tipo" DEFAULT 'descuento' NOT NULL;
  ALTER TABLE "aviso" ADD COLUMN "codigo" varchar;
  ALTER TABLE "aviso" ADD COLUMN "desde" timestamp(3) with time zone;
  ALTER TABLE "aviso" ADD COLUMN "hasta" timestamp(3) with time zone;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_aviso_fk" FOREIGN KEY ("aviso_id") REFERENCES "public"."aviso"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_aviso_id_idx" ON "payload_locked_documents_rels" USING btree ("aviso_id");
  CREATE INDEX "aviso_updated_at_idx" ON "aviso" USING btree ("updated_at");
  CREATE INDEX "aviso_created_at_idx" ON "aviso" USING btree ("created_at");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_aviso_fk";
  
  DROP INDEX "aviso_updated_at_idx";
  DROP INDEX "aviso_created_at_idx";
  DROP INDEX "payload_locked_documents_rels_aviso_id_idx";
  ALTER TABLE "aviso" ALTER COLUMN "version" SET DEFAULT 'aviso-1';
  ALTER TABLE "aviso" ALTER COLUMN "version" SET NOT NULL;
  ALTER TABLE "aviso" ALTER COLUMN "titulo" SET DEFAULT 'Tenemos algo que contarte';
  ALTER TABLE "aviso" ALTER COLUMN "mensaje" SET DEFAULT 'Escribe aqui el aviso.';
  ALTER TABLE "aviso" ALTER COLUMN "updated_at" DROP DEFAULT;
  ALTER TABLE "aviso" ALTER COLUMN "updated_at" DROP NOT NULL;
  ALTER TABLE "aviso" ALTER COLUMN "created_at" DROP DEFAULT;
  ALTER TABLE "aviso" ALTER COLUMN "created_at" DROP NOT NULL;
  ALTER TABLE "aviso" DROP COLUMN "tipo";
  ALTER TABLE "aviso" DROP COLUMN "codigo";
  ALTER TABLE "aviso" DROP COLUMN "desde";
  ALTER TABLE "aviso" DROP COLUMN "hasta";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "aviso_id";
  DROP TYPE "public"."enum_aviso_tipo";`)
}
