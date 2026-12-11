import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * La lista de espera de cada pieza, y las tiradas numeradas.
 *
 * `interesados` guarda a quien pidio aviso por una pieza que todavia no
 * existe; `edicion` y `edicion_total` en piezas convierten una pieza en una
 * tanda corta y contada.
 *
 * Los IF EXISTS del `down` no son adorno: el DROP TABLE ... CASCADE de
 * arriba ya se lleva la clave ajena que apunta a `interesados`, asi que sin
 * ellos la cadena de migraciones se rompe al reconstruir la base desde
 * cero. Es el mismo fallo del generador que ya aparecio al quitar las
 * carpetas, y lo canta `npm run migraciones:probar`.
 */

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "interesados" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"pieza_id" integer NOT NULL,
  	"whatsapp" varchar NOT NULL,
  	"nombre" varchar,
  	"avisado" boolean DEFAULT false,
  	"notas_internas" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "piezas" ADD COLUMN "edicion" boolean DEFAULT false;
  ALTER TABLE "piezas" ADD COLUMN "edicion_total" numeric;
  ALTER TABLE "_piezas_v" ADD COLUMN "version_edicion" boolean DEFAULT false;
  ALTER TABLE "_piezas_v" ADD COLUMN "version_edicion_total" numeric;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "interesados_id" integer;
  ALTER TABLE "interesados" ADD CONSTRAINT "interesados_pieza_id_piezas_id_fk" FOREIGN KEY ("pieza_id") REFERENCES "public"."piezas"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "interesados_pieza_idx" ON "interesados" USING btree ("pieza_id");
  CREATE INDEX "interesados_whatsapp_idx" ON "interesados" USING btree ("whatsapp");
  CREATE INDEX "interesados_updated_at_idx" ON "interesados" USING btree ("updated_at");
  CREATE INDEX "interesados_created_at_idx" ON "interesados" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_interesados_fk" FOREIGN KEY ("interesados_id") REFERENCES "public"."interesados"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_interesados_id_idx" ON "payload_locked_documents_rels" USING btree ("interesados_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "interesados" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "interesados" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_interesados_fk";
  
  DROP INDEX IF EXISTS "payload_locked_documents_rels_interesados_id_idx";
  ALTER TABLE "piezas" DROP COLUMN "edicion";
  ALTER TABLE "piezas" DROP COLUMN "edicion_total";
  ALTER TABLE "_piezas_v" DROP COLUMN "version_edicion";
  ALTER TABLE "_piezas_v" DROP COLUMN "version_edicion_total";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "interesados_id";`)
}
