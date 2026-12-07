import { appendFileSync } from 'node:fs'

import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'
import { LARGO_CODIGO, conGuion, nuevoCodigo } from '../lib/codigo'

/**
 * Los codigos cortos, tambien para lo que ya estaba en la base.
 *
 * Hasta ahora el token solo se acortaba al crear: lo de antes se quedaba
 * con sus 32 o 36 caracteres de randomUUID. O sea que el buscador de
 * pedidos servia para lo nuevo y para lo viejo no, que es justo lo que no
 * tiene sentido explicarle a un cliente que llama preguntando por su
 * pedido de la semana pasada.
 *
 * ---
 *
 * ESTO CAMBIA ENLACES QUE YA SE MANDARON.
 *
 * Un token es la llave de una cotizacion: cambiarlo deja fuera el enlace
 * que el cliente tiene en su WhatsApp. No hay forma de acortar un codigo
 * y que el largo siga abriendo, salvo guardar los dos, y no vale la pena
 * cargar con una columna de por vida por un punado de filas.
 *
 * Por eso la migracion apunta cada cambio, viejo -> nuevo, con el nombre
 * y el WhatsApp del cliente al lado. Esa lista es para volver a mandar el
 * enlace a quien lo tenga, y son dos o tres mensajes.
 *
 * Va al log del despliegue y tambien a codigos-cambiados.txt, porque la
 * salida del despliegue se la lleva el primer scroll y esta lista no se
 * puede reconstruir: el token viejo ya no existe en ningun sitio.
 *
 * El codigo lo genera `nuevoCodigo()`, el mismo del resto de la
 * aplicacion: azar del sistema operativo via Web Crypto, no `random()` de
 * Postgres, que es un PRNG sembrado por sesion y predecible.
 *
 * Pasar dos veces no hace nada: solo toca los que no miden ya 8.
 */

/* Las tres tablas con token. `cotizaciones` no esta: ese es el dbName de
   Solicitudes, que son las peticiones de la web y no tienen enlace. */
const TABLAS = ['cotizaciones_oficiales', 'pedidos', 'presupuestos'] as const

const LISTA = 'codigos-cambiados.txt'

/* Que no se pueda escribir el archivo no es razon para abortar: el cambio
   de token ya esta hecho y la linea tambien esta en el log. */
function apuntar(linea: string) {
  try {
    appendFileSync(LISTA, linea + '\n', 'utf8')
  } catch {
    /* el log ya lo tiene */
  }
}

export async function up({ db, payload }: MigrateUpArgs): Promise<void> {
  /*
   * Los cortos que ya hay, para no repetir ninguno.
   *
   * Con 32^8 combinaciones y unas docenas de filas la colision es
   * practicamente imposible, pero `token` es UNIQUE en pedidos y en
   * cotizaciones: una colision no seria un codigo repetido, seria el
   * despliegue caido a medias. Un Set y un while cuestan dos lineas.
   */
  const usados = new Set<string>()
  for (const tabla of TABLAS) {
    const { rows } = await db.execute(
      sql`SELECT "token" FROM ${sql.raw(`"${tabla}"`)} WHERE length("token") = ${LARGO_CODIGO}`,
    )
    for (const fila of rows) usados.add(String(fila.token))
  }

  let cambiados = 0

  for (const tabla of TABLAS) {
    /* La columna del nombre no se llama igual en las tres: en pedidos es
       `cliente_nombre` y en las otras dos `cliente`. Se pide con alias
       para que el resto del bucle no tenga que saberlo. */
    const nombre = tabla === 'pedidos' ? 'cliente_nombre' : 'cliente'

    const { rows } = await db.execute(
      sql`SELECT "id", "token",
                 ${sql.raw(`"${nombre}"`)} AS quien,
                 "cliente_whatsapp" AS whatsapp
            FROM ${sql.raw(`"${tabla}"`)}
           WHERE "token" IS NOT NULL
             AND length("token") <> ${LARGO_CODIGO}
           ORDER BY "id"`,
    )

    for (const fila of rows) {
      let codigo = nuevoCodigo()
      while (usados.has(codigo)) codigo = nuevoCodigo()
      usados.add(codigo)

      await db.execute(
        sql`UPDATE ${sql.raw(`"${tabla}"`)} SET "token" = ${codigo} WHERE "id" = ${fila.id}`,
      )

      /* El nombre y el WhatsApp van en el log a proposito: son lo que
         hace falta para volver a mandar el enlace. */
      const de = [fila.quien, fila.whatsapp].filter(Boolean).join(' ')
      const linea = `${tabla} #${fila.id}${de ? ` ${de}` : ''}: ${fila.token} -> ${conGuion(codigo)}`
      payload.logger.info(`codigo corto · ${linea}`)
      apuntar(`${new Date().toISOString()}  ${linea}`)
      cambiados++
    }
  }

  payload.logger.info(
    cambiados === 0
      ? 'codigo corto · no habia ningun token largo, nada que cambiar'
      : `codigo corto · ${cambiados} enlaces acortados. Estan en ${LISTA}: hay que volver a mandarlos por WhatsApp.`,
  )
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  /*
   * No hay vuelta atras: el token largo no se guarda en ningun sitio, asi
   * que `down` no puede reconstruirlo. Volver atras de verdad es restaurar
   * un respaldo (despliegue/respaldo.sh).
   */
  payload.logger.warn(
    'codigo corto · los tokens largos no se guardaron: esto no se puede deshacer, hay que restaurar un respaldo',
  )
}
