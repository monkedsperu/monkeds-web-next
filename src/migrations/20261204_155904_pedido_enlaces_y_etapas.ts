import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_pedidos_etapas" AS ENUM('adelanto_pendiente', 'modelado', 'impresion', 'imprimado', 'pintado', 'listo', 'enviado', 'entregado');
  CREATE TABLE "pedidos_etapas" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_pedidos_etapas",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  ALTER TABLE "pedidos" ADD COLUMN "presupuesto_id" integer;
  ALTER TABLE "pedidos_etapas" ADD CONSTRAINT "pedidos_etapas_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."pedidos"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "pedidos_etapas_order_idx" ON "pedidos_etapas" USING btree ("order");
  CREATE INDEX "pedidos_etapas_parent_idx" ON "pedidos_etapas" USING btree ("parent_id");
  ALTER TABLE "pedidos" ADD CONSTRAINT "pedidos_presupuesto_id_presupuestos_id_fk" FOREIGN KEY ("presupuesto_id") REFERENCES "public"."presupuestos"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "pedidos_presupuesto_idx" ON "pedidos" USING btree ("presupuesto_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pedidos_etapas" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "pedidos_etapas" CASCADE;
  ALTER TABLE "pedidos" DROP CONSTRAINT "pedidos_presupuesto_id_presupuestos_id_fk";
  
  DROP INDEX "pedidos_presupuesto_idx";
  ALTER TABLE "pedidos" DROP COLUMN "presupuesto_id";
  DROP TYPE "public"."enum_pedidos_etapas";`)
}
