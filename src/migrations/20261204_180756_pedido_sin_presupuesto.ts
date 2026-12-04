import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pedidos" DROP CONSTRAINT "pedidos_presupuesto_id_presupuestos_id_fk";
  
  DROP INDEX "pedidos_presupuesto_idx";
  ALTER TABLE "pedidos" DROP COLUMN "presupuesto_id";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pedidos" ADD COLUMN "presupuesto_id" integer;
  ALTER TABLE "pedidos" ADD CONSTRAINT "pedidos_presupuesto_id_presupuestos_id_fk" FOREIGN KEY ("presupuesto_id") REFERENCES "public"."presupuestos"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "pedidos_presupuesto_idx" ON "pedidos" USING btree ("presupuesto_id");`)
}
