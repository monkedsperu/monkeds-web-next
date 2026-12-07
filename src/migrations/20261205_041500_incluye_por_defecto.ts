import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Que las cotizaciones que ya existen tengan su lista de "que incluye".
 *
 * La lista dejo de aplicarse por detras al pintar el PDF y pasa a
 * escribirse en cada cotizacion, para poder borrar lo que no aplique.
 * Las que se hicieron antes tienen el campo vacio: sin esto, su PDF
 * saldria de golpe sin esa seccion.
 *
 * Y el primer punto pasa a ser "Obtencion del modelo 3D", que es cierto
 * tanto si se modela como si se compra el archivo. Asi no hay que
 * borrarlo pieza por pieza.
 *
 * ---
 *
 * Esto estaba escrito con la API de Payload (findGlobal, find, update) y
 * NO funcionaba sobre una base nueva.
 *
 * La API de Payload consulta siempre segun la configuracion de hoy, no
 * segun el esquema que hay en este punto de la cadena. Al reconstruir
 * desde cero, el `findGlobal({ slug: 'costos' })` de aqui pedia la
 * columna `costos_incluye.cuando`, que no se crea hasta la migracion
 * siguiente, y la reconstruccion se caia con "column costos_incluye.cuando
 * does not exist". El servidor nunca lo noto porque alli el esquema ya
 * estaba empujado por el modo desarrollo antes de correr las migraciones.
 *
 * De ahi la regla: una migracion de datos va en SQL. El SQL dice
 * exactamente las columnas que existen en este punto y no cambia de
 * opinion cuando cambia la configuracion. Lo comprueba
 * despliegue/probar-migraciones.sh.
 */

const VIEJO = 'Modelado y preparación del archivo para impresión'
const NUEVO = 'Obtención del modelo 3D'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  // El texto nuevo en la plantilla.
  await db.execute(sql`
    UPDATE "costos_incluye" SET "punto" = ${NUEVO} WHERE "punto" = ${VIEJO};`)

  /*
   * Y copiada a cada cotizacion que no tenga lista propia.
   *
   * `NOT EXISTS` y no `LEFT JOIN ... IS NULL` porque lo que se pregunta es
   * si esa cotizacion tiene alguna fila, no cuantas: asi una cotizacion
   * que ya tenia su lista se queda exactamente como estaba.
   */
  await db.execute(sql`
    INSERT INTO "cotizaciones_oficiales_incluye" ("_order", "_parent_id", "id", "punto")
    SELECT ci."_order", c."id", gen_random_uuid()::text, ci."punto"
      FROM "cotizaciones_oficiales" c
      CROSS JOIN "costos_incluye" ci
     WHERE NOT EXISTS (
       SELECT 1 FROM "cotizaciones_oficiales_incluye" x WHERE x."_parent_id" = c."id"
     );`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  // Solo el texto de la plantilla. Las filas copiadas se quedan: no hay
  // forma de distinguir las que puso esto de las que escribio alguien.
  await db.execute(sql`
    UPDATE "costos_incluye" SET "punto" = ${VIEJO} WHERE "punto" = ${NUEVO};`)
}
