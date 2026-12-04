import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "piezas" ADD COLUMN "fecha_entrega" timestamp(3) with time zone;
  ALTER TABLE "_piezas_v" ADD COLUMN "version_fecha_entrega" timestamp(3) with time zone;
  ALTER TABLE "aviso" ADD COLUMN "pieza_id" integer;
  ALTER TABLE "aviso" ADD CONSTRAINT "aviso_pieza_id_piezas_id_fk" FOREIGN KEY ("pieza_id") REFERENCES "public"."piezas"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "aviso_pieza_idx" ON "aviso" USING btree ("pieza_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "aviso" DROP CONSTRAINT "aviso_pieza_id_piezas_id_fk";
  
  DROP INDEX "aviso_pieza_idx";
  ALTER TABLE "piezas" DROP COLUMN "fecha_entrega";
  ALTER TABLE "_piezas_v" DROP COLUMN "version_fecha_entrega";
  ALTER TABLE "aviso" DROP COLUMN "pieza_id";`)
}
