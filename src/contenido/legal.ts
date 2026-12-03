/**
 * SEMILLA. Estos textos ya NO se publican desde aquí: la fuente real es la
 * colección Páginas del panel (Contenido → Páginas). Este archivo solo lo lee
 * `npm run paginas:sembrar` para cargarlos la primera vez, o para volver a
 * dejarlos como estaban con `npm run paginas:sembrar -- --forzar`.
 *
 * Editar aquí no cambia nada en la web.
 *
 *
 * Las preguntas frecuentes, los términos y los cambios y devoluciones son los
 * textos que ya estaban publicados en monkeds.com, traídos tal cual salvo dos
 * ajustes: los medios de pago (la web nueva no lleva pasarela, solo Yape y
 * transferencia) y las tarifas de envío, que aquí van con el monto cerrado.
 *
 * Privacidad y libro de reclamaciones siguen siendo borradores propios.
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
    ojo: 'Centro de ayuda',
    resumen:
      'Si tienes dudas sobre nuestros productos, tiempos de producción, envíos o políticas de garantía, aquí encontrarás la información detallada.',
    bloques: [
      { h: '¿Qué tipo de productos y servicios ofrecen en Monkeds?' },
      {
        p: 'Nos especializamos en figuras de colección, bustos y esculturas de personajes de la cultura pop, anime, videojuegos, series y películas. Ofrecemos tanto productos terminados en stock como servicio de fabricación a pedido, pintado profesional y diseño 3D, de tipo orgánico y técnico (CAD).',
      },

      { h: '¿Con qué materiales trabajan?' },
      {
        lista: [
          'Resina de alta definición: es nuestro material principal para figuras y personajes, porque permite capturar detalles ultra precisos en rostros, texturas y ropa.',
          'Filamento FDM (PLA / PETG): lo usamos para bases, estructuras resistentes o piezas de gran tamaño, como bustos a escala 1:1, que no requieren un detalle tan diminuto.',
        ],
      },
      {
        p: 'El material se selecciona y coordina contigo según las necesidades y el presupuesto del proyecto.',
      },

      { h: '¿Ofrecen servicio de diseño o modelado 3D digital?' },
      {
        p: 'Sí, modelamos en 3D desde cero, tanto orgánico como CAD. Este servicio tiene un costo independiente de la impresión y varía según la modalidad que elijas:',
      },
      {
        lista: [
          'Licencia de uso para producción con nosotros: el modelo se queda en Monkeds.',
          'Entrega del archivo digital .STL para uso personal.',
          'Cesión de derechos de autor y/o archivos editables.',
        ],
      },

      { h: '¿Los productos están listos para envío o son a pedido?' },
      {
        p: 'Hay una sección de piezas en stock con disponibilidad inmediata. Por lo general, el stock tiene un precio promocional inferior al de los encargos personalizados. Renovamos el catálogo constantemente.',
      },

      { h: '¿Cuánto tiempo tarda en elaborarse un pedido personalizado?' },
      {
        p: 'Los tiempos son referenciales y varían según la complejidad, el tamaño y la disponibilidad en taller:',
      },
      {
        lista: [
          'Figura completa (impresión + pintado): de 2 a 3 semanas.',
          'Solo servicio de impresión: 1 semana aproximadamente.',
          'Solo servicio de pintado: 1 semana aproximadamente.',
        ],
      },
      { p: 'El tiempo exacto de entrega se confirma formalmente al momento de la cotización.' },

      { h: '¿Puedo realizar cambios a mi pedido una vez confirmado?' },
      {
        lista: [
          'Antes de iniciar el proceso: puedes modificarlo sin costo, por ejemplo cambiar la paleta de colores de referencia si aún no se ha pintado, o ajustar la escala si aún no se ha impreso.',
          'Si el proceso ya inició: cualquier cambio queda sujeto a evaluación técnica y podría generar costos adicionales.',
        ],
      },

      { h: '¿Hacen envíos a todo el Perú?' },
      {
        p: 'Sí. En Lima Metropolitana trabajamos con couriers privados y entregamos directamente a domicilio con tarifa plana de S/ 20. A provincia enviamos por agencias de confianza como Olva Courier y Shalom, con tarifa plana de S/ 40.',
      },
      {
        p: 'Por la naturaleza delicada de las piezas, nos reservamos el derecho de enviar algunas figuras por partes para que hagas el ensamblado y pegado final. Esto previene roturas y daños causados por el transporte de las agencias.',
      },

      { h: '¿Realizan envíos internacionales?' },
      {
        p: 'Sí, a países seleccionados. Para cotizar y gestionar un envío fuera del Perú escríbenos por WhatsApp.',
      },

      { h: '¿Cuánto tarda en llegar mi paquete una vez despachado?' },
      {
        lista: ['Lima: 1 día hábil aproximadamente.', 'Provincias: de 2 a 5 días hábiles aproximadamente.'],
      },

      { h: '¿Puedo recoger mi pedido de forma presencial?' },
      {
        p: 'La única entrega presencial sin costo adicional se hace en nuestro taller de Breña, con fecha y hora coordinadas de antemano. En casos excepcionales también entregamos en las ferias donde estemos participando comercialmente.',
      },
      {
        p: 'Si prefieres mandar tu propio motorizado o servicio de delivery al taller, deberás cancelar el 100% del saldo antes de que entreguemos la pieza al repartidor. Monkeds no se responsabiliza por daños o roturas ocurridos durante un transporte gestionado por el cliente.',
      },

      { h: '¿Qué medios de pago aceptan?' },
      {
        p: 'Yape y transferencia bancaria. No usamos pasarela de pago: coordinamos el pago por WhatsApp y te confirmamos la recepción. Los encargos empiezan con un adelanto del 50%, o del 30% en piezas sobre S/ 1000, y el saldo se paga antes del despacho.',
      },

      { h: '¿Emiten boleta o factura?' },
      {
        p: 'Sí. Monkeds es una marca comercial de Smart Craft S.A.C., así que emitimos boleta o factura por cada compra. Para boleta necesitamos tu DNI; para factura, el RUC y la razón social.',
      },

      { h: '¿Cómo aseguran que el producto no se rompa en el camino?' },
      {
        p: 'Empacamos cada pieza minuciosamente con materiales de alta amortiguación —espumas protectoras y plástico de burbujas— y rotulamos el paquete como FRÁGIL de forma visible.',
      },

      { h: '¿Qué sucede si el producto presenta algún daño al llegar?' },
      {
        p: 'En Lima tienes hasta 24 horas desde que recibes el paquete para revisarlo y reportarnos cualquier inconformidad; en provincia, hasta 48 horas desde que la agencia marca el paquete como arribado. Lo detallamos en cambios y devoluciones.',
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
    ojo: 'Condiciones de compra y de servicio',
    resumen:
      'El sitio web monkeds.com y sus canales oficiales de atención son operados por Smart Craft S.A.C., sociedad identificada con R.U.C. N.º 20615909450, titular exclusiva de los derechos de la marca comercial Monkeds.',
    bloques: [
      { h: '1. Generalidades' },
      {
        p: 'Este documento regula el uso de la plataforma, la compra de productos en stock y los servicios de modelado 3D, fabricación digital, impresión (resina y FDM) y pintado ofrecidos por Monkeds. Al realizar una compra en la web, solicitar una cotización o abonar un pedido, el cliente acepta expresamente y sin reserva todas las condiciones aquí descritas.',
      },

      { h: '2. Precios, pagos y facturación' },
      {
        lista: [
          'Medios de pago: Yape y transferencia bancaria. No operamos pasarela de pago en la web; el pago se coordina por WhatsApp y Monkeds confirma su recepción.',
          'Proyectos personalizados: todo pedido a medida o servicio de fabricación se inicia con un adelanto mínimo del 50% del valor total cotizado, o del 30% en piezas cuyo precio supere los S/ 1000. El saldo restante deberá cancelarse obligatoriamente antes del despacho de la pieza.',
          'Vigencia de cotizaciones: 15 días calendario desde su emisión.',
          'Comprobantes de pago: todas las ventas incluyen la emisión de boleta o factura electrónica.',
        ],
      },

      { h: '3. Tiempos de producción y modificaciones' },
      {
        p: 'Los plazos de entrega son referenciales y varían según la complejidad y la disponibilidad del taller: una figura completa (impresión y pintado) toma de 2 a 3 semanas; solo impresión o solo pintado, 1 semana aproximadamente.',
      },
      {
        lista: [
          'Antes de iniciar: el cliente podrá solicitar ajustes de color de referencia o de escala sin costo extra, siempre que no haya empezado la impresión o la pintura.',
          'Una vez iniciado el proceso: no se aceptarán cambios de diseño o escala, salvo previa evaluación técnica y asunción de los costos adicionales por parte del cliente.',
        ],
      },

      { h: '4. Envíos, puntos de entrega y transferencia de riesgo' },
      {
        p: 'Entregas presenciales. La única entrega presencial gratuita se realiza en nuestro taller de Breña, previa coordinación. Excepcionalmente se podrán acordar entregas en ferias donde Monkeds participe comercialmente.',
      },
      {
        p: 'Delivery privado gestionado por el cliente. Si el cliente decide enviar su propio servicio de transporte, motorizado o aplicativo de delivery al taller, deberá cancelar el 100% del saldo del pedido antes de la entrega de la pieza al repartidor. Monkeds / Smart Craft S.A.C. no se responsabiliza por pérdidas, caídas, mal manejo o daños provocados durante ese transporte.',
      },
      {
        p: 'Envíos por courier o agencia.',
      },
      {
        lista: [
          'Lima Metropolitana: envío a domicilio con courier privado bajo tarifa plana de S/ 20.',
          'Provincia: despacho mediante agencias como Olva Courier o Shalom, con tarifa plana de S/ 40 y un tránsito promedio de 2 a 5 días hábiles.',
          'Desensamblado por seguridad: Monkeds se reserva el derecho de enviar ciertas piezas divididas en partes para que el cliente realice el pegado y ensamblado final, minimizando los riesgos de rotura en agencia.',
          'Seguro de transporte: para envíos a provincia, el cliente puede solicitar la contratación del seguro que ofrecen las agencias (Shalom u Olva Courier), cuyo costo aproximado es del 5% del valor declarado de la pieza.',
        ],
      },

      { h: '5. Inspección, reclamaciones y garantías por daños' },
      {
        p: 'Los plazos de revisión, los supuestos cubiertos y las soluciones disponibles están detallados en la página de cambios y devoluciones, que forma parte de estos términos.',
      },

      { h: '6. Propiedad intelectual y licencias de diseños 3D' },
      {
        p: 'Archivos suministrados por el cliente. El cliente declara poseer los derechos de autor o las licencias comerciales sobre los archivos 3D (.STL, .OBJ) que envíe para impresión. Monkeds actúa únicamente como proveedor del servicio de manufactura a pedido.',
      },
      { p: 'Diseños 3D desarrollados por Monkeds (orgánico o CAD):' },
      {
        lista: [
          'Titularidad: Monkeds / Smart Craft S.A.C. conserva la titularidad absoluta de los derechos de autor y la propiedad intelectual sobre todos los modelos 3D diseñados o esculpidos internamente.',
          'Uso personal: el pago por el servicio de diseño incluye únicamente la fabricación de la pieza física o una licencia de uso personal. Queda estrictamente prohibida la reventa, la duplicación masiva o la comercialización digital o física de dichos archivos o piezas.',
          'Cesión de derechos o archivos editables: si el cliente requiere los archivos .STL, archivos editables o la cesión de derechos comerciales para producción propia, deberá solicitarlo expresamente en la cotización y estará sujeto a un costo adicional por transferencia de derechos comerciales.',
        ],
      },

      { h: '7. Tolerancias de fabricación y acabados' },
      {
        p: 'Por la naturaleza técnica de la impresión 3D (resina y FDM) y del acabado manual con pintura acrílica, pueden existir leves variaciones de tono, líneas de capa o texturas mínimas respecto a los renders digitales presentados en la tienda o en la cotización. Esto no se considera un defecto de fabricación.',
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
        p: 'Solo lo necesario para atender tu pedido: nombre, número de WhatsApp, correo si nos lo das, y los datos de facturación (DNI o RUC y razón social). Si compras un modelo digital, además dejamos registrada la compra para poder reenviarte el archivo si lo pierdes.',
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
    ojo: 'Inspección, reclamaciones y garantías',
    resumen:
      'Revisa la pieza apenas la recibas. Los plazos de abajo son los que tienes para reportarnos cualquier inconformidad con fotos o video.',
    bloques: [
      { h: 'Entregas en Lima Metropolitana (delivery de Monkeds)' },
      {
        p: 'Tienes un plazo máximo de 24 horas desde la recepción del paquete para verificar el estado de la pieza y reportar cualquier inconformidad con pruebas en foto o video. Pasadas las 24 horas se asume la total conformidad del cliente y no se admitirán reclamos ni devoluciones.',
      },
      {
        p: 'Monkeds solo responde por los daños ocurridos en el servicio de delivery que contrata Monkeds. No nos hacemos responsables por daños causados por un transporte o delivery gestionado por el cliente. Si el daño ocurrió bajo nuestra responsabilidad:',
      },
      {
        lista: [
          'Restauración o reemplazo: recepcionamos el producto para restaurarlo, en el caso de piezas personalizadas, o reemplazarlo, en el caso de piezas producidas en masa.',
          'Auto-reparación opcional: si prefieres reparar el daño por tus propios medios, se puede acordar un reembolso parcial de hasta el 20% del valor de la pieza, previa evaluación por videollamada. El desembolso se procesa en un plazo máximo de 2 semanas.',
        ],
      },

      { h: 'Envíos a provincia (agencias)' },
      {
        p: 'Cuentas con un plazo máximo de 48 horas desde que la agencia marca el paquete como arribado o entregado para reportar cualquier daño.',
      },
      {
        lista: [
          'Si optas por reparar la pieza por tu cuenta, se podrá coordinar un reembolso parcial no mayor al 20% del valor del producto, sujeto a validación por videollamada.',
          'Seguro de envío: al hacer el pedido puedes solicitar el seguro de transporte que gestionamos con la agencia (Shalom u Olva Courier). Cuesta alrededor del 5% del valor de la pieza y cubre las eventualidades del trayecto según las políticas de la agencia elegida.',
        ],
      },

      { h: 'Piezas en stock' },
      {
        p: 'Tienes 7 días calendario desde que recibes la pieza para pedir el cambio o la devolución, siempre que esté sin usar y en su empaque original. El costo del envío de retorno corre por cuenta del cliente, salvo que el motivo sea un defecto nuestro.',
      },

      { h: 'Piezas por encargo' },
      {
        p: 'Al ser hechas a medida para un cliente concreto, no admiten devolución por cambio de opinión. Sí respondemos por defectos de fabricación o por una pieza que no corresponde a lo acordado.',
      },

      { h: 'Qué cubre la garantía por defecto de fabricación' },
      {
        p: 'Cubrimos burbujas, capas mal curadas, pintura mal adherida y piezas mal pegadas. No cubre el desgaste por manipulación, las caídas ni la exposición directa al sol, que amarillea la resina. Tampoco las leves variaciones de tono o textura propias del pintado a mano, detalladas en los términos y condiciones.',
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

