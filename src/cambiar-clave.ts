import { getPayload } from 'payload'
import config from '@payload-config'

/**
 * Cambia la contrasena de un usuario del panel desde la linea de comandos.
 * Para cuando no te acuerdas de la vieja y el "olvide mi contrasena" no es
 * practico.
 *
 *   npm run clave -- admin@monkeds.com 'la-nueva-contrasena'
 *
 * Las comillas simples importan: sin ellas, la shell se come los $ y los !
 * de una contrasena decente.
 */

const [correo, nueva] = process.argv.slice(2)

if (!correo || !nueva) {
  console.error("Uso: npm run clave -- correo@ejemplo.com 'contrasena-nueva'")
  process.exit(1)
}

if (nueva.length < 10) {
  console.error('Pon al menos 10 caracteres. El panel esta abierto en internet.')
  process.exit(1)
}

const payload = await getPayload({ config })

const { docs } = await payload.find({
  collection: 'users',
  where: { email: { equals: correo } },
  limit: 1,
})

if (!docs[0]) {
  console.error(`No existe ningun usuario con el correo ${correo}.`)
  const todos = await payload.find({ collection: 'users', limit: 20 })
  console.error('Los que hay:', todos.docs.map((u) => u.email).join(', '))
  process.exit(1)
}

await payload.update({
  collection: 'users',
  id: docs[0].id,
  data: { password: nueva },
})

console.log(`Contrasena cambiada para ${correo}.`)
process.exit(0)
