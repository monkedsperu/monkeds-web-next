import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "cotizaciones" ADD COLUMN "etiqueta" varchar;
  ALTER TABLE "presupuestos" ADD COLUMN "etiqueta" varchar;
  ALTER TABLE "cotizaciones_oficiales" ADD COLUMN "etiqueta" varchar;
  ALTER TABLE "pedidos" ADD COLUMN "etiqueta" varchar;`)

  /*
   * Las fichas que ya existen tambien necesitan su rotulo: sin el saldrian
   * en blanco en todos los desplegables, que es peor que el nombre suelto
   * que habia antes. Se arma con lo mismo que usan los hooks, en SQL para
   * no tener que releer y reguardar cada fila.
   */
  await db.execute(sql`
    UPDATE "cotizaciones" SET "etiqueta" =
      concat_ws(' · ', nullif("contacto_nombre", ''), nullif("servicio"::text, ''))
      WHERE "etiqueta" IS NULL;

    UPDATE "presupuestos" SET "etiqueta" =
      concat_ws(' · ', nullif("titulo", ''),
        case when "precio_final" is not null then 'S/ ' || round("precio_final") end,
        nullif("cliente", ''))
      WHERE "etiqueta" IS NULL;

    UPDATE "cotizaciones_oficiales" SET "etiqueta" =
      concat_ws(' · ', nullif("titulo", ''),
        case when "total" is not null then 'S/ ' || round("total") end,
        nullif("cliente", ''))
      WHERE "etiqueta" IS NULL;

    UPDATE "pedidos" SET "etiqueta" =
      concat_ws(' · ', 'MK-' || lpad("id"::text, 4, '0'), nullif("cliente_nombre", ''),
        case when "total" is not null then 'S/ ' || round("total") end)
      WHERE "etiqueta" IS NULL;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "cotizaciones" DROP COLUMN "etiqueta";
  ALTER TABLE "presupuestos" DROP COLUMN "etiqueta";
  ALTER TABLE "cotizaciones_oficiales" DROP COLUMN "etiqueta";
  ALTER TABLE "pedidos" DROP COLUMN "etiqueta";`)
}
