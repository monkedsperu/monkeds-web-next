import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * El STL deja de ser obligatorio para publicar un modelo.
 *
 * De la lista "Archivos incluidos" al visitante solo le llega la etiqueta:
 * la web enseña que trae el pack y cuenta cuantos son. El archivo subido no
 * se sirve en ningun sitio, porque no hay ruta de descarga -- el STL se
 * cobra y se manda por WhatsApp a mano. Obligar a adjuntarlo era pedir
 * trabajo por un archivo que nadie baja de aqui.
 *
 * El `down` solo funciona si ninguna fila quedo sin archivo, y es correcto
 * que sea asi: no se puede volver a exigir algo que ya esta vacio. Habria
 * que rellenar esas filas antes de revertir.
 */

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "modelos_archivos" ALTER COLUMN "archivo_id" DROP NOT NULL;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "modelos_archivos" ALTER COLUMN "archivo_id" SET NOT NULL;`)
}
