import { appendFileSync } from 'node:fs'
import { getPayload } from 'payload'
import { sql } from '@payloadcms/db-postgres'
import config from '@payload-config'
import { LARGO_CODIGO, conGuion, nuevoCodigo } from '@/lib/codigo'

/**
 * Les pone un codigo corto a las cotizaciones, pedidos y presupuestos que
 * ya estaban en la base.
 *
 *   npm run codigos:acortar          <- solo ensena lo que haria
 *   npm run codigos:acortar:hacerlo  <- lo hace
 *
 * Hasta ahora el token solo se acortaba al crear: lo de antes se quedaba
 * con sus 32 o 36 caracteres de randomUUID. O sea que el buscador de
 * pedidos servia para lo nuevo y no para lo viejo, que es justo lo que no
 * tiene sentido explicarle a un cliente que llama preguntando por su
 * pedido de la semana pasada.
 *
 * ---
 *
 * ESTO CAMBIA ENLACES QUE YA SE MANDARON.
 *
 * Un token es la llave de una cotizacion: cambiarlo deja fuera el enlace
 * que el cliente tiene en su WhatsApp. No hay forma de acortar un codigo
 * y que el largo siga abriendo, salvo guardar los dos.
 *
 * Por eso es un script y no una migracion. Una migracion la corre
 * desplegar.sh sola, y una reescritura que le cambia el enlace al cliente
 * no es algo que deba pasar por detras un martes cualquiera: se corre
 * cuando tu decidas, mirando primero la lista.
 *
 * Y por eso el comando de ensayo no escribe nada: ensena la lista y para.
 *
 * Son dos comandos y no una bandera porque `payload run` se come lo que
 * parece una bandera: con `-- --hacerlo` el script recibe argv vacio (los
 * posicionales si pasan, pero un `-- hacerlo` suelto es facil de olvidar
 * y de escribir mal). Dos nombres no se prestan a confusion, y cross-env
 * pone la variable igual en Windows y en el servidor.
 *
 * Pasarlo dos veces no hace nada: solo toca los que no miden ya 8.
 */

/* Las tres tablas con token. `cotizaciones` no esta: ese es el dbName de
   Solicitudes, que son las peticiones de la web y no tienen enlace. */
const TABLAS = ['cotizaciones_oficiales', 'pedidos', 'presupuestos'] as const

const LISTA = 'codigos-cambiados.txt'

const hacerlo = process.env.ACORTAR === 'hacerlo'

const payload = await getPayload({ config })
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = (payload.db as any).drizzle

/*
 * Los cortos que ya hay, para no repetir ninguno.
 *
 * Con 32^8 combinaciones y unas docenas de filas la colision es
 * practicamente imposible, pero `token` es UNIQUE en pedidos y en
 * cotizaciones: una colision no seria un codigo repetido, seria el script
 * muerto a medias. Un Set y un while cuestan dos lineas.
 */
const usados = new Set<string>()
for (const tabla of TABLAS) {
  const { rows } = await db.execute(
    sql`SELECT "token" FROM ${sql.raw(`"${tabla}"`)} WHERE length("token") = ${LARGO_CODIGO}`,
  )
  for (const fila of rows) usados.add(String(fila.token))
}

const cambios: string[] = []

for (const tabla of TABLAS) {
  /* La columna del nombre no se llama igual en las tres: en pedidos es
     `cliente_nombre` y en las otras dos `cliente`. Se pide con alias para
     que el resto del bucle no tenga que saberlo. */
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

    if (hacerlo) {
      await db.execute(
        sql`UPDATE ${sql.raw(`"${tabla}"`)} SET "token" = ${codigo} WHERE "id" = ${fila.id}`,
      )
    }

    /* El nombre y el WhatsApp van en la lista a proposito: son lo que hace
       falta para volver a mandar el enlace. */
    const de = [fila.quien, fila.whatsapp].filter(Boolean).join(' ')
    cambios.push(`${tabla} #${fila.id}${de ? ` ${de}` : ''}: ${fila.token} -> ${conGuion(codigo)}`)
  }
}

if (cambios.length === 0) {
  console.log('No hay ningun token largo: todo esta ya en codigo corto.')
  process.exit(0)
}

console.log('')
for (const linea of cambios) console.log(`  ${linea}`)
console.log('')

if (!hacerlo) {
  console.log(`${cambios.length} enlace(s) se acortarian. No he tocado nada.`)
  console.log('Si la lista esta bien:  npm run codigos:acortar:hacerlo')
  process.exit(0)
}

/*
 * La lista a un archivo, no solo a pantalla.
 *
 * Es lo que hace falta para reenviarle el enlace a cada cliente, y no se
 * puede reconstruir despues: el token viejo ya no existe en ningun sitio.
 * Que no se pueda escribir el archivo no aborta nada -- el cambio ya esta
 * hecho y la lista esta arriba en pantalla.
 */
const sello = new Date().toISOString()
try {
  appendFileSync(LISTA, cambios.map((l) => `${sello}  ${l}`).join('\n') + '\n', 'utf8')
  console.log(`${cambios.length} enlace(s) acortados. La lista quedo en ${LISTA}.`)
} catch {
  console.log(`${cambios.length} enlace(s) acortados. No pude escribir ${LISTA}: copia la lista de arriba.`)
}
console.log('Hay que volver a mandarles el enlace por WhatsApp a los de la lista.')

process.exit(0)
