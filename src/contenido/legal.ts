/**
 * Páginas de texto. Están escritas como BORRADOR razonable para una empresa
 * peruana que vende por encargo; revísalas (sobre todo plazos de devolución
 * y datos de la empresa) antes de lanzar.
 */
export type PaginaLegal = {
  slug: string
  titulo: string
  ojo: string
  resumen?: string
  bloques: { h?: string; p?: string; lista?: string[] }[]
}

export const PAGINAS: PaginaLegal[] = [
  {
    slug: 'preguntas-frecuentes',
    titulo: 'Preguntas frecuentes',
    ojo: 'Lo que siempre nos preguntan',
    bloques: [
      { h: '¿Cuánto demora una figura?' },
      {
        p: 'Entre 4 y 6 semanas desde que recibimos el adelanto, según el tamaño y la complejidad del pintado. Lo que está marcado "En stock" sale de inmediato.',
      },
      { h: '¿Cómo se paga?' },
      {
        p: 'Adelanto del 50% para empezar, o 30% en piezas sobre S/ 1000. El saldo se paga cuando la pieza está terminada y te mandamos las fotos finales. Aceptamos Yape y transferencia bancaria.',
      },
      { h: '¿Emiten boleta o factura?' },
      {
        p: 'Sí. Somos empresa formal y emitimos ambas. Para boleta necesitamos tu DNI; para factura, el RUC y la razón social.',
      },
      { h: '¿Mi personaje no está en el catálogo?' },
      {
        p: 'Es lo normal: casi todo lo que hacemos es por encargo. Mándanos el nombre o una foto y buscamos los modelos 3D disponibles. Si no existe ninguno, lo esculpimos desde cero.',
      },
      { h: '¿Hacen envíos?' },
      {
        p: 'Enviamos por Olva Courier a todo el Perú con tarifa plana: S/ 20 a Lima y S/ 40 a provincia. También puedes recoger en el taller, encontrarnos en una feria, o coordinar un envío al extranjero.',
      },
      { h: '¿De qué material son?' },
      {
        p: 'Resina fotosensible de alta definición, curada y sellada. Son piezas de colección, no juguetes: no están pensadas para el uso rudo ni para niños pequeños.',
      },
      { h: '¿Puedo ver cómo va mi pedido?' },
      {
        p: 'Sí. Cada pedido tiene un enlace de seguimiento que te mandamos por WhatsApp, con la etapa en la que está y las fotos que vamos subiendo desde el taller.',
      },
    ],
  },
  {
    slug: 'terminos',
    titulo: 'Términos y condiciones',
    ojo: 'Borrador — revisar antes de publicar',
    resumen:
      'Estas condiciones rigen los pedidos hechos a Monkeds, marca comercial de Smart Craft S.A.C.',
    bloques: [
      { h: '1. Pedidos y presupuesto' },
      {
        p: 'Todo pedido por encargo parte de un presupuesto que confirmamos por escrito antes de empezar. El precio incluye el modelado o la búsqueda del modelo, la impresión, el pintado y la base acordada. No se inicia ninguna producción sin el adelanto.',
      },
      { h: '2. Adelantos y saldo' },
      {
        p: 'El adelanto es del 50% del total, o del 30% en piezas cuyo precio supere los S/ 1000. El saldo se paga una vez terminada la pieza, antes del envío o la entrega. El adelanto cubre materiales y horas de trabajo ya realizadas.',
      },
      { h: '3. Plazos' },
      {
        p: 'Los plazos indicados son estimados y empiezan a correr desde la confirmación del adelanto. Un retraso en la aprobación del modelo por parte del cliente corre el plazo en la misma medida.',
      },
      { h: '4. Cancelaciones' },
      {
        p: 'Puedes cancelar antes de que empiece la impresión y te devolvemos el adelanto menos los costos ya incurridos. Una vez impresa la pieza, el adelanto no es reembolsable, porque se trata de un trabajo hecho a medida.',
      },
      { h: '5. Propiedad intelectual' },
      {
        p: 'El cliente encarga la impresión y el pintado de un modelo de su elección y declara contar con los derechos o con un uso permitido sobre él. Monkeds presta un servicio de fabricación y acabado artesanal sobre ese encargo.',
      },
      { h: '6. Naturaleza de las piezas' },
      {
        p: 'Cada pieza se pinta a mano, por lo que pueden existir pequeñas variaciones respecto a las fotos de referencia. Esas variaciones son parte del trabajo artesanal y no constituyen un defecto.',
      },
    ],
  },
  {
    slug: 'privacidad',
    titulo: 'Políticas de privacidad',
    ojo: 'Borrador — revisar antes de publicar',
    bloques: [
      { h: 'Qué datos guardamos' },
      {
        p: 'Solo lo necesario para atender tu pedido: nombre, número de WhatsApp, correo si nos lo das, y los datos de facturación (DNI o RUC y razón social). Si compras un modelo digital, además tu cuenta y tus descargas.',
      },
      { h: 'Para qué los usamos' },
      {
        lista: [
          'Responder tu consulta y armar el presupuesto.',
          'Producir, facturar y enviar tu pedido.',
          'Darte acceso a tus descargas si compraste un modelo digital.',
        ],
      },
      { h: 'Con quién los compartimos' },
      {
        p: 'Con nadie, salvo lo imprescindible para entregarte el pedido: la empresa de envíos y la SUNAT para el comprobante.',
      },
      { h: 'Tus derechos' },
      {
        p: 'Puedes pedirnos acceder, corregir o eliminar tus datos escribiéndonos por WhatsApp o al correo de contacto. Conservamos lo que la ley nos obliga a conservar para efectos tributarios.',
      },
      { h: 'Cookies' },
      {
        p: 'La web guarda en tu navegador si prefieres el modo claro u oscuro. Nada más: no usamos cookies de publicidad ni de seguimiento entre sitios.',
      },
    ],
  },
  {
    slug: 'cambios-devoluciones',
    titulo: 'Cambios y devoluciones',
    ojo: 'Borrador — revisar antes de publicar',
    bloques: [
      { h: 'Piezas en stock' },
      {
        p: 'Tienes 7 días calendario desde que recibes la pieza para pedir el cambio o la devolución, siempre que esté sin usar y en su empaque original. El costo del envío de retorno corre por cuenta del cliente, salvo que el motivo sea un defecto nuestro.',
      },
      { h: 'Piezas por encargo' },
      {
        p: 'Al ser hechas a medida para un cliente concreto, no admiten devolución por cambio de opinión. Sí respondemos por defectos de fabricación o por una pieza que no corresponde a lo acordado.',
      },
      { h: 'Daños en el transporte' },
      {
        p: 'Si la pieza llega dañada, mándanos fotos del empaque y de la pieza dentro de las 48 horas de recibida. Reparamos o reponemos la pieza sin costo.',
      },
      { h: 'Defectos de fabricación' },
      {
        p: 'Cubrimos burbujas, capas mal curadas, pintura mal adherida o piezas mal pegadas. No cubre el desgaste por manipulación, caídas ni la exposición directa al sol, que amarillea la resina.',
      },
    ],
  },
  {
    slug: 'libro-de-reclamaciones',
    titulo: 'Libro de reclamaciones',
    ojo: 'Conforme al Código de Protección y Defensa del Consumidor',
    resumen:
      'Conforme a lo establecido en el Código de Protección y Defensa del Consumidor (Ley N.º 29571), esta tienda cuenta con un Libro de Reclamaciones a tu disposición.',
    bloques: [
      { h: 'Cómo presentar un reclamo o una queja' },
      {
        p: 'Escríbenos por WhatsApp o al correo de contacto indicando tus datos (nombre, documento, teléfono y correo), el detalle de lo ocurrido y lo que pides. Dejamos constancia en el libro y te respondemos dentro del plazo de ley.',
      },
      { h: 'Diferencia entre reclamo y queja' },
      {
        lista: [
          'Reclamo: disconformidad con el producto o el servicio recibido.',
          'Queja: malestar respecto a la atención, no con el producto en sí.',
        ],
      },
      {
        p: 'La formulación del reclamo no impide acudir a otras vías de solución de controversias ni es requisito previo para denunciar ante el INDECOPI.',
      },
    ],
  },
]

export const getPaginaLegal = (slug: string) => PAGINAS.find((p) => p.slug === slug)
