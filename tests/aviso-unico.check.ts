/**
 * Solo puede haber un aviso encendido.
 *
 * Lo garantiza un hook, no la memoria del admin, asi que conviene que algo
 * lo compruebe: si el hook se rompe, la web no falla, simplemente empieza a
 * elegir un cartel al azar entre los encendidos y nadie se entera.
 *
 *   npm run payload -- run tests/aviso-unico.check.ts
 *
 * Crea dos avisos de prueba y los borra al terminar.
 */
import assert from 'assert'
import { getPayload } from 'payload'
import config from '@payload-config'

const payload = await getPayload({ config })
const creados: number[] = []

const crear = async (titulo: string, activo: boolean) => {
  const doc = await payload.create({
    collection: 'aviso',
    data: { titulo, tipo: 'info', mensaje: 'prueba', donde: 'portada', retrasoSeg: 0, activo },
    overrideAccess: true,
  })
  creados.push(doc.id as number)
  return doc
}

const encendidos = async () =>
  (await payload.find({ collection: 'aviso', where: { activo: { equals: true } }, limit: 100 }))
    .docs

try {
  // Se apunta lo que ya hubiera encendido para dejarlo como estaba.
  const antes = (await encendidos()).map((d) => d.id as number)

  const uno = await crear('prueba uno', true)
  assert.deepStrictEqual(
    (await encendidos()).map((d) => d.id),
    [uno.id],
    'al encender el primero deberian apagarse los que ya estaban',
  )

  const dos = await crear('prueba dos', true)
  const ahora = await encendidos()
  assert.strictEqual(ahora.length, 1, `hay ${ahora.length} avisos encendidos, tiene que haber 1`)
  assert.strictEqual(ahora[0].id, dos.id, 'el ultimo encendido tiene que ser el que manda')

  // Apagar el unico encendido deja la web sin cartel, que es valido.
  await payload.update({
    collection: 'aviso',
    id: dos.id,
    data: { activo: false },
    overrideAccess: true,
  })
  assert.strictEqual((await encendidos()).length, 0, 'apagar el unico deberia dejar cero')

  console.log('bien: solo un aviso encendido a la vez')

  if (antes.length > 0) {
    await payload.update({
      collection: 'aviso',
      id: antes[0],
      data: { activo: true },
      overrideAccess: true,
    })
    console.log('restaurado el aviso que estaba encendido:', antes[0])
  }
} finally {
  for (const id of creados) {
    await payload.delete({ collection: 'aviso', id, overrideAccess: true })
  }
}
process.exit(0)
