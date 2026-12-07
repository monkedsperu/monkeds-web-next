/**
 * La cadena: presupuesto -> cotizacion -> pedido.
 *
 *   npm run payload -- run tests/cadena-venta.check.ts
 *
 * Cada eslabon copia del anterior y no hay que escribir nada dos veces.
 * Crea datos de prueba y los borra al terminar.
 */
import assert from 'assert'
import { getPayload } from 'payload'
import config from '@payload-config'

const payload = await getPayload({ config })
const creados: { col: 'presupuestos' | 'cotizaciones' | 'pedidos' | 'solicitudes'; id: number }[] = []
const apuntar = (col: 'presupuestos' | 'cotizaciones' | 'pedidos' | 'solicitudes', id: number) =>
  creados.unshift({ col, id })

const r2 = (n: number) => Math.round(n * 100) / 100

try {
  // Una peticion de la web, para ver que los estados avanzan solos.
  const sol = await payload.create({
    collection: 'solicitudes',
    data: {
      estado: 'nueva',
      servicio: 'figura',
      contactoNombre: 'Cliente de prueba',
      contactoWhatsapp: '51999888777',
      // Lo que marco en la calculadora de la web.
      escala: '1/6',
      personajes: 2,
      alturaCm: 32,
      base: 'diorama',
      acabado: 'premium',
      envio: 'provincia',
    },
    overrideAccess: true,
  })
  apuntar('solicitudes', sol.id as number)

  // Un presupuesto hecho desde esa peticion hereda lo que eligio: eso es
  // lo que evita releer el mensaje y teclearlo otra vez.
  const desdeSolicitud = await payload.create({
    collection: 'presupuestos',
    data: {
      estado: 'borrador',
      trabajo: 'completo',
      titulo: 'Desde la web',
      tamano: 'chica',
      cantidad: 1,
      cotizacion: sol.id,
    },
    overrideAccess: true,
  })
  apuntar('presupuestos', desdeSolicitud.id as number)
  assert.strictEqual(desdeSolicitud.cliente, 'Cliente de prueba')
  assert.strictEqual(desdeSolicitud.escala, '1/6')
  assert.strictEqual(desdeSolicitud.personajes, 2)
  assert.strictEqual(desdeSolicitud.alturaCm, 32)
  assert.strictEqual(desdeSolicitud.base, 'diorama')
  assert.strictEqual(desdeSolicitud.acabado, 'premium')
  assert.strictEqual(desdeSolicitud.envio, 'provincia')

  // 1. El presupuesto: el borrador interno donde se calcula el coste.
  const presu = await payload.create({
    collection: 'presupuestos',
    data: {
      estado: 'borrador',
      trabajo: 'completo',
      titulo: 'Cadena de prueba',
      cliente: 'Cliente de prueba',
      clienteWhatsapp: '51999888777',
      cantidad: 1,
      gramosResina: 300,
      horasResina: 8,
      horasTrabajo: 6,
      tamano: 'mediana',
      cotizacion: sol.id,
      // La foto de la pieza tiene que llegar hasta el seguimiento: es lo
      // unico que el cliente reconoce de su pedido antes del primer avance.
      imagen: 1,
    },
    overrideAccess: true,
  })
  apuntar('presupuestos', presu.id as number)
  assert.ok(presu.precioFinal && presu.precioFinal > 0, 'el presupuesto calcula un precio')
  // El rotulo de los desplegables: con el monto, no un nombre suelto.
  // El rotulo dice de que tipo es: en un desplegable de cuarenta filas
  // mezcladas, saber si miras una solicitud o un pedido es lo primero.
  /*
   * La lista de que incluye nace aqui, en la pantalla donde se decide la
   * pieza: es donde hay que poder quitar lo que no lleve.
   */
  assert.ok(presu.incluye?.length, 'el presupuesto nace con la lista de que incluye')
  assert.ok(
    (presu.incluye ?? []).some((x) => /obtenci/i.test(x.punto ?? '')),
    'y empieza por la obtencion del modelo',
  )

  /*
   * A quien trae su figura no se le promete imprimirla, ni se le cobran
   * las pinturas a quien pinta el mismo.
   */
  const soloPintado = await payload.create({
    collection: 'presupuestos',
    data: {
      estado: 'borrador',
      trabajo: 'pintado',
      titulo: 'Solo pintado',
      tamano: 'mediana',
      cantidad: 1,
      horasTrabajo: 6,
    },
    overrideAccess: true,
  })
  apuntar('presupuestos', soloPintado.id as number)
  const puntos = (soloPintado.incluye ?? []).map((x) => x.punto ?? '')
  assert.ok(!puntos.some((t) => /impresi/i.test(t)), `no deberia prometer impresion: ${puntos}`)
  assert.ok(puntos.some((t) => /pintado/i.test(t)), 'pero si el pintado')

  const soloImpresion = await payload.create({
    collection: 'presupuestos',
    data: {
      estado: 'borrador',
      trabajo: 'impresion',
      titulo: 'Solo impresion',
      tamano: 'mediana',
      cantidad: 1,
      horasTrabajo: 6,
    },
    overrideAccess: true,
  })
  apuntar('presupuestos', soloImpresion.id as number)
  const puntos2 = (soloImpresion.incluye ?? []).map((x) => x.punto ?? '')
  assert.ok(!puntos2.some((t) => /pintado/i.test(t)), 'no deberia prometer pintado')
  // Y sin pintar, tampoco se cobran las pinturas.
  assert.ok(
    (soloImpresion.subtotal ?? 0) < (soloPintado.subtotal ?? 0),
    `impresion ${soloImpresion.subtotal} deberia costar menos que pintado ${soloPintado.subtotal}`,
  )

  assert.ok(presu.etiqueta?.startsWith('Presupuesto - '), presu.etiqueta ?? '')
  assert.ok(presu.etiqueta?.includes('Cadena de prueba'), 'el rotulo lleva de que es')
  assert.ok(presu.etiqueta?.includes('S/'), 'y cuanto cuesta')

  // 2. La cotizacion: copia del presupuesto lo que ve el cliente.
  const cot = await payload.create({
    collection: 'cotizaciones',
    data: {
      estado: 'borrador',
      presupuesto: presu.id,
      titulo: 'Cadena de prueba',
    },
    overrideAccess: true,
  })

  // La solicitud llega sola por el presupuesto: la cadena queda atada de
  // punta a punta sin volver a buscarla.
  const idSol = typeof cot.solicitud === 'object' ? cot.solicitud?.id : cot.solicitud
  assert.strictEqual(idSol, sol.id, 'la cotizacion hereda la solicitud del presupuesto')

  // Cotizar es responder: la peticion deja de estar "Nueva" sola.
  const solTrasCotizar = await payload.findByID({ collection: 'solicitudes', id: sol.id })
  assert.strictEqual(solTrasCotizar.estado, 'respondida')
  apuntar('cotizaciones', cot.id as number)

  assert.strictEqual(cot.cliente, 'Cliente de prueba')
  assert.strictEqual(cot.clienteWhatsapp, '51999888777')
  assert.strictEqual(cot.precioBase, presu.precioFinal)
  assert.strictEqual(cot.total, presu.precioFinal)
  assert.ok(cot.lineas?.length, 'copia el desglose que ve el cliente')
  assert.ok(cot.token, 'y tiene su enlace')
  // Payload devuelve la relacion poblada o como id segun la profundidad,
  // asi que se acepta cualquiera de las dos formas.
  const idImagen = typeof cot.imagen === 'object' ? cot.imagen?.id : cot.imagen
  assert.strictEqual(idImagen, 1, 'la cotizacion hereda la foto del presupuesto')
  /*
   * Que incluye se escribe en la cotizacion al crearla, no se aplica
   * invisible al pintar el PDF: solo asi se puede borrar lo que no
   * aplique, y lo borrado se queda borrado.
   */
  assert.ok(cot.incluye?.length, 'la cotizacion nace con la lista de que incluye')
  assert.strictEqual(
    cot.incluye?.length,
    presu.incluye?.length,
    'y es la del presupuesto, no la plantilla otra vez',
  )
  const sinModelado = (cot.incluye ?? []).filter((x) => !/modelado/i.test(x.punto ?? ''))
  const recortada = await payload.update({
    collection: 'cotizaciones',
    id: cot.id,
    data: { incluye: sinModelado.map((x) => ({ punto: x.punto })) },
    overrideAccess: true,
  })
  assert.strictEqual(recortada.incluye?.length, sinModelado.length)
  assert.ok(
    !(recortada.incluye ?? []).some((x) => /modelado/i.test(x.punto ?? '')),
    'lo que se borra no vuelve al guardar',
  )

  // La nota libre nace visible: lo normal es escribirla para que la lea.
  const conNota = await payload.update({
    collection: 'cotizaciones',
    id: cot.id,
    data: { nota: 'La capa va suelta, se pone y se quita.' },
    overrideAccess: true,
  })
  assert.strictEqual(conNota.notaVisible, true, 'por defecto se le enseña')
  const callada = await payload.update({
    collection: 'cotizaciones',
    id: cot.id,
    data: { notaVisible: false },
    overrideAccess: true,
  })
  assert.strictEqual(callada.nota, conNota.nota, 'apagarla no borra el texto')
  assert.strictEqual(callada.notaVisible, false)

  assert.ok(cot.etiqueta?.startsWith('Cotizacion - '), cot.etiqueta ?? '')
  assert.ok(cot.etiqueta?.includes('S/'), 'y su rotulo lleva el monto')

  // Subtotal + IGV suman el total exactamente. Antes no: la diferencia era
  // la renta, y el cliente que sumaba no le cuadraba.
  assert.strictEqual(r2(cot.subtotal! + cot.igv!), cot.total, 'subtotal + IGV = total')
  assert.strictEqual(cot.subtotal, r2(cot.total! / (1 + cot.pctIgv! / 100)))

  // 3. El ajuste vive aqui, no en el presupuesto.
  const conDescuento = await payload.update({
    collection: 'cotizaciones',
    id: cot.id,
    data: { ajuste: -50 },
    overrideAccess: true,
  })
  assert.strictEqual(conDescuento.total, r2(cot.total! - 50), 'el descuento baja el total')
  assert.strictEqual(
    r2(conDescuento.subtotal! + conDescuento.igv!),
    conDescuento.total,
    'y las tres cifras siguen cuadrando',
  )
  // El presupuesto no se entera: es un borrador, la cotizacion ya es suya.
  const presuReleido = await payload.findByID({ collection: 'presupuestos', id: presu.id })
  assert.strictEqual(presuReleido.precioFinal, presu.precioFinal)

  // 4. El pedido nace de la cotizacion.
  const pedido = await payload.create({
    collection: 'pedidos',
    data: { cotizacion: cot.id, estado: 'cotizado', comprobante: 'boleta', entrega: 'olva' },
    overrideAccess: true,
  })
  apuntar('pedidos', pedido.id as number)

  assert.strictEqual(pedido.clienteNombre, 'Cliente de prueba')
  assert.strictEqual(pedido.clienteWhatsapp, '51999888777')
  assert.strictEqual(pedido.items?.length, 1)
  assert.strictEqual(pedido.items?.[0].descripcion, 'Cadena de prueba')
  assert.strictEqual(pedido.items?.[0].precioUnit, conDescuento.precioUnitario)
  // El cliente pidio provincia en la web; eso llega hasta la forma de
  // entrega del pedido, y su coste ya iba dentro del precio.
  assert.strictEqual(pedido.entrega, 'olva')
  assert.strictEqual(pedido.costoEnvio ?? 0, 0)
  assert.ok(pedido.token, 'y su enlace de seguimiento')

  // Y abrir el pedido da por aceptada la cotizacion, que si no se queda
  // en "Borrador" para siempre y la lista miente.
  const cotTrasPedido = await payload.findByID({ collection: 'cotizaciones', id: cot.id })
  assert.strictEqual(cotTrasPedido.estado, 'aceptada')
  // El plazo viaja, pero la fecha no se fija hasta que entra el adelanto:
  // lo prometido es "tantas semanas desde el adelanto".
  assert.strictEqual(pedido.semanas, cot.semanas ?? 4, 'el plazo viene de la cotizacion')
  assert.ok(!pedido.fechaEntrega, 'sin adelanto todavia no hay fecha')

  const pagado = await payload.update({
    collection: 'pedidos',
    id: pedido.id,
    data: { pagos: [{ concepto: 'adelanto', metodo: 'yape', monto: 100, fecha: '2026-12-04' }] },
    overrideAccess: true,
  })
  assert.ok(pagado.fechaEntrega, 'al apuntar el adelanto se fija la fecha')
  assert.strictEqual(
    new Date(pagado.fechaEntrega!).toISOString().slice(0, 10),
    '2027-01-01',
    'cuatro semanas despues del adelanto',
  )

  // Y el seguimiento la alcanza a traves de la cotizacion, que es de
  // donde la saca la pagina del cliente.
  const conFoto = await payload.findByID({ collection: 'pedidos', id: pedido.id, depth: 2 })
  const suCot = conFoto.cotizacion
  assert.ok(typeof suCot === 'object' && suCot, 'el pedido trae su cotizacion poblada')
  assert.ok(
    typeof suCot.imagen === 'object' && suCot.imagen?.url,
    'y dentro, la foto con su url lista para pintar',
  )
  assert.ok(pedido.etiqueta?.startsWith('Pedido - '), pedido.etiqueta ?? '')
  assert.ok(pedido.etiqueta?.includes('Cliente de prueba'), 'y su rotulo, el cliente')

  // Lo corregido a mano no se pisa al volver a guardar.
  await payload.update({
    collection: 'pedidos',
    id: pedido.id,
    data: { clienteNombre: 'Nombre corregido' },
    overrideAccess: true,
  })
  const releido = await payload.update({
    collection: 'pedidos',
    id: pedido.id,
    data: { notasInternas: 'otra cosa' },
    overrideAccess: true,
  })
  assert.strictEqual(releido.clienteNombre, 'Nombre corregido')

  // 5. Sin cotizacion, el pedido sigue pidiendo los datos.
  await assert.rejects(
    payload.create({
      collection: 'pedidos',
      data: { estado: 'cotizado', comprobante: 'boleta', entrega: 'olva' },
      overrideAccess: true,
    }),
    'un pedido sin cotizacion y sin datos no deberia guardarse',
  )

  // 6. Los campos con valor por defecto tambien se heredan.
  //
  //    `semanas`, `cantidad`, `personajes` y `piezasIntercambiables` traen
  //    valor por defecto, asi que nunca llegan vacios y la copia "solo si
  //    esta vacio" no los tocaba: un presupuesto de 5 semanas y 3 unidades
  //    generaba una cotizacion que prometia 4 semanas y 1 unidad.
  const preDef = await payload.create({
    collection: 'presupuestos',
    overrideAccess: true,
    data: {
      titulo: 'Pieza con plazo propio',
      cliente: 'Cliente de prueba',
      semanas: 9,
      cantidad: 3,
      personajes: 2,
      piezasIntercambiables: 4,
      gramosResina: 100,
      horasResina: 4,
      horasTrabajo: 2,
      tamano: 'chica',
    } as never,
  })
  apuntar('presupuestos', preDef.id)

  const cotDef = await payload.create({
    collection: 'cotizaciones',
    overrideAccess: true,
    data: { presupuesto: preDef.id, estado: 'borrador' } as never,
  })
  apuntar('cotizaciones', cotDef.id)

  assert.strictEqual(cotDef.semanas, 9, 'la cotizacion prometio otro plazo que el presupuesto')
  assert.strictEqual(cotDef.cantidad, 3, 'la cotizacion perdio las unidades')
  assert.strictEqual(cotDef.personajes, 2, 'la cotizacion perdio los personajes')
  assert.strictEqual(cotDef.piezasIntercambiables, 4, 'la cotizacion perdio las piezas extra')

  // 7. Y aceptarla desde el pedido no le borra el dinero ni le cambia el enlace.
  const antes = await payload.findByID({
    collection: 'cotizaciones', id: cotDef.id, depth: 0, overrideAccess: true,
  })
  const pedDef = await payload.create({
    collection: 'pedidos',
    overrideAccess: true,
    data: { cotizacion: cotDef.id, estado: 'cotizado', comprobante: 'boleta' } as never,
  })
  apuntar('pedidos', pedDef.id)

  const despues = await payload.findByID({
    collection: 'cotizaciones', id: cotDef.id, depth: 0, overrideAccess: true,
  })
  assert.strictEqual(despues.estado, 'aceptada')
  assert.strictEqual(despues.total, antes.total, 'crear el pedido puso la cotizacion en cero')
  assert.strictEqual(despues.token, antes.token, 'crear el pedido roto el enlace ya enviado')
  assert.ok(
    despues.total != null && despues.total > 0,
    'la cotizacion de referencia no tenia importe, la prueba no probaba nada',
  )
  assert.strictEqual(
    r2((despues.subtotal ?? 0) + (despues.igv ?? 0)),
    despues.total,
    'subtotal + IGV tiene que dar el total',
  )

  console.log('bien: presupuesto -> cotizacion -> pedido')
} finally {
  for (const { col, id } of creados) {
    await payload.delete({ collection: col, id, overrideAccess: true }).catch(() => {})
  }
}
process.exit(0)
