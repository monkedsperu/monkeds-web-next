import { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'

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
 */

const VIEJO = 'Modelado y preparación del archivo para impresión'
const NUEVO = 'Obtención del modelo 3D'

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const costos = await payload.findGlobal({ slug: 'costos', req })
  const puntos = (costos.incluye ?? []).map((x) => ({
    punto: x.punto === VIEJO ? NUEVO : x.punto,
  }))

  // El texto nuevo tambien en la plantilla.
  if ((costos.incluye ?? []).some((x) => x.punto === VIEJO)) {
    await payload.updateGlobal({ slug: 'costos', data: { incluye: puntos }, req })
  }

  if (puntos.length === 0) return

  const { docs } = await payload.find({
    collection: 'cotizaciones',
    limit: 1000,
    depth: 0,
    req,
    overrideAccess: true,
  })

  for (const c of docs) {
    if (c.incluye?.length) continue
    await payload.update({
      collection: 'cotizaciones',
      id: c.id,
      data: { incluye: puntos },
      req,
      overrideAccess: true,
    })
  }
}

export async function down({ payload, req }: MigrateDownArgs): Promise<void> {
  const costos = await payload.findGlobal({ slug: 'costos', req })
  if (!(costos.incluye ?? []).some((x) => x.punto === NUEVO)) return
  await payload.updateGlobal({
    slug: 'costos',
    data: {
      incluye: (costos.incluye ?? []).map((x) => ({
        punto: x.punto === NUEVO ? VIEJO : x.punto,
      })),
    },
    req,
  })
}
