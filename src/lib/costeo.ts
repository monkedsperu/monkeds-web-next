/**
 * El coste real de una pieza, y el precio que sale de ahí.
 *
 * Es la hoja de cálculo de Edgar pasada a código, con una diferencia: aquí
 * la pieza puede llevar resina, filamento o los dos. Cada material tiene su
 * propio precio por kilo, su depreciación por hora y su consumo eléctrico,
 * porque una GKTwo y una FDM no cuestan lo mismo de tener encendida.
 *
 * Nada de esto lo ve el cliente. Al cliente se le da un precio y lo que
 * recibe por él; el desglose es nuestro.
 */

export type Tamano = 'chica' | 'mediana' | 'grande'

/**
 * Que parte del trabajo se hace.
 *
 * No todos los encargos son la pieza entera: unos traen la figura ya
 * impresa para que se la pintemos, y otros solo quieren el bulto impreso
 * porque pintan ellos.
 */
export type Trabajo = 'completo' | 'impresion' | 'pintado'

/** Lo que se configura una vez y vale para todos los presupuestos. */
export type Tarifas = {
  tipoCambio: number

  resinaPrecioKgUsd: number
  resinaDepreciacionHora: number
  resinaElectricidadHora: number

  filamentoPrecioKgUsd: number
  filamentoDepreciacionHora: number
  filamentoElectricidadHora: number

  pagoPorHora: number
  /** Cómo se reparte el sueldo. Técnico + comercial debe dar 100. */
  pctTecnico: number

  /** Colchón sobre el material por impresiones fallidas y mermas. */
  pctFallas: number
  /** Lo que queremos ganar sobre el coste de producción. */
  pctGanancia: number

  /** Guantes, papel, alcohol: fijo por proyecto. */
  insumosTaller: number
  /** Pinturas y empaque, que dependen del tamaño. */
  porTamano: Record<Tamano, { pinturas: number; packaging: number }>

  pctIgv: number
  pctRenta: number
}

/** Lo que se mide en cada pieza concreta. */
export type Proyecto = {
  gramosResina: number
  horasResina: number
  gramosFilamento: number
  horasFilamento: number
  horasTrabajo: number
  tamano: Tamano
  /** Por defecto, la pieza entera. */
  trabajo?: Trabajo
  /** Cuántas iguales. Multiplica material y horas, no los insumos fijos. */
  cantidad: number
}

export type Linea = { concepto: string; monto: number }

export type Costeo = {
  /** Reparto del material, para saber de un vistazo qué se usó. */
  mezcla: { resina: number; filamento: number }
  lineas: Linea[]
  /**
   * Las mismas lineas agrupadas en los tres monton que se entienden.
   *
   * Hace falta porque `subtotal` incluye tu propia mano de obra, y
   * llamarlo "materiales y maquina" era mentir: una parte de ese coste
   * es sueldo que acaba en tu bolsillo, no gasto que se va.
   */
  grupos: {
    /** Resina, filamento, fallas, insumos, pinturas, empaque. */
    materiales: number
    /** La luz que se come imprimiendo. */
    luz: number
    /** Lo que se gasta la impresora por usarla. */
    maquina: number
    /** Lo que te pagas por las horas: tecnico mas comercial. */
    trabajo: number
  }
  subtotal: number
  utilidad: number
  valorNeto: number
  /** Extras y envío: ya son precio de venta, no pasan por el margen. */
  adicionales: number
  /** Sobre lo que se calculan los impuestos. */
  baseImponible: number
  igv: number
  renta: number
  precioFinal: number
  /** Lo que habria costado sin forzar el precio. Igual a precioFinal si no se forzo. */
  precioCalculado: number
  /** Si el precio se puso a mano en vez de salir del calculo. */
  forzado: boolean
  /** Lo que cuesta cada unidad si son varias. */
  precioUnitario: number
}

const r2 = (n: number) => Math.round(n * 100) / 100

/** Traduce el global `costos` del panel a las tarifas que usa `costear`. */
export function tarifasDesdeGlobal(g: Record<string, unknown>): Tarifas {
  const n = (k: string, porDefecto: number) => {
    const v = g[k]
    return typeof v === 'number' && Number.isFinite(v) ? v : porDefecto
  }
  const t = (g.porTamano ?? {}) as Record<string, unknown>
  const nt = (k: string, porDefecto: number) => {
    const v = t[k]
    return typeof v === 'number' && Number.isFinite(v) ? v : porDefecto
  }

  return {
    tipoCambio: n('tipoCambio', 3.5),
    resinaPrecioKgUsd: n('resinaPrecioKgUsd', 20),
    resinaDepreciacionHora: n('resinaDepreciacionHora', 1),
    resinaElectricidadHora: n('resinaElectricidadHora', 0.3),
    filamentoPrecioKgUsd: n('filamentoPrecioKgUsd', 20),
    filamentoDepreciacionHora: n('filamentoDepreciacionHora', 0.6),
    filamentoElectricidadHora: n('filamentoElectricidadHora', 0.25),
    pagoPorHora: n('pagoPorHora', 10),
    pctTecnico: n('pctTecnico', 70),
    pctFallas: n('pctFallas', 10),
    pctGanancia: n('pctGanancia', 60),
    insumosTaller: n('insumosTaller', 3),
    porTamano: {
      chica: { pinturas: nt('chicaPinturas', 5), packaging: nt('chicaPackaging', 3) },
      mediana: { pinturas: nt('medianaPinturas', 10), packaging: nt('medianaPackaging', 6) },
      grande: { pinturas: nt('grandePinturas', 18), packaging: nt('grandePackaging', 10) },
    },
    pctIgv: n('pctIgv', 18),
    pctRenta: n('pctRenta', 1.5),
  }
}

/**
 * Extras (luces LED, placa grabada) y envío.
 *
 * Van aparte del coste de producción a propósito: aquí ya pones el precio
 * de venta, no lo que te cuesta, así que no deben pasar por el margen de
 * ganancia otra vez. Sí entran en la base del IGV, porque en Perú el
 * traslado se factura.
 */
export type Adicional = { concepto: string; monto: number }

/**
 * Los extras y el envio elegidos, con su nombre y su precio de catalogo.
 *
 * Vive aqui y no en la coleccion porque lo necesitan dos sitios: el hook
 * que guarda el presupuesto y el resumen que lo calcula en vivo mientras
 * escribes. Dos copias de esta logica acabarian dando dos precios
 * distintos para la misma pieza, que es la peor forma de descubrir un
 * error de copia.
 */
export function adicionalesDe(
  precios: {
    extras?: { clave?: string | null; nombre?: string | null; precio?: number | null }[] | null
    envios?: { clave?: string | null; nombre?: string | null; precio?: number | null }[] | null
  },
  extras: string[] | null | undefined,
  envio: string | null | undefined,
): Adicional[] {
  const lista: Adicional[] = []
  for (const clave of extras ?? []) {
    const e = (precios.extras ?? []).find((x) => x.clave === clave)
    if (e) lista.push({ concepto: e.nombre ?? '', monto: e.precio ?? 0 })
  }
  const v = (precios.envios ?? []).find((x) => x.clave === envio)
  if (v && (v.precio ?? 0) > 0) {
    lista.push({ concepto: `Envio - ${v.nombre}`, monto: v.precio ?? 0 })
  }
  return lista
}

export function costear(
  p: Proyecto,
  t: Tarifas,
  adicionales: Adicional[] = [],
  /** Precio puesto a mano. Cede la ganancia, nunca los costes ni los impuestos. */
  precioForzado?: number | null,
): Costeo {
  const unidades = Math.max(1, p.cantidad || 1)

  const costeGramoResina = (t.resinaPrecioKgUsd * t.tipoCambio) / 1000
  const costeGramoFilamento = (t.filamentoPrecioKgUsd * t.tipoCambio) / 1000

  const gResina = p.gramosResina * unidades
  const gFilamento = p.gramosFilamento * unidades
  const hResina = p.horasResina * unidades
  const hFilamento = p.horasFilamento * unidades

  const materialResina = gResina * costeGramoResina
  const materialFilamento = gFilamento * costeGramoFilamento
  const material = materialResina + materialFilamento

  const gramos = gResina + gFilamento
  const mezcla = gramos
    ? { resina: r2((gResina / gramos) * 100), filamento: r2((gFilamento / gramos) * 100) }
    : { resina: 0, filamento: 0 }

  const tam = t.porTamano[p.tamano]
  const manoObra = p.horasTrabajo * unidades * t.pagoPorHora
  const depreciacion = hResina * t.resinaDepreciacionHora + hFilamento * t.filamentoDepreciacionHora
  const electricidad =
    hResina * t.resinaElectricidadHora + hFilamento * t.filamentoElectricidadHora

  const lineas: Linea[] = []
  if (materialResina) lineas.push({ concepto: 'Resina', monto: r2(materialResina) })
  if (materialFilamento) lineas.push({ concepto: 'Filamento', monto: r2(materialFilamento) })
  lineas.push(
    { concepto: `Margen por fallas (${t.pctFallas}%)`, monto: r2(material * (t.pctFallas / 100)) },
    { concepto: 'Insumos de taller', monto: r2(t.insumosTaller) },
    // Las pinturas solo si se pinta: en un encargo de solo impresion el
    // cliente pinta el mismo, y cobrarselas es cobrar lo que no se gasta.
    ...(p.trabajo === 'impresion'
      ? []
      : [{ concepto: 'Pinturas y acabados', monto: r2(tam.pinturas * unidades) }]),
    { concepto: 'Empaque', monto: r2(tam.packaging * unidades) },
    { concepto: 'Depreciación de equipos', monto: r2(depreciacion) },
    { concepto: 'Consumo eléctrico', monto: r2(electricidad) },
    { concepto: `Trabajo técnico (${t.pctTecnico}%)`, monto: r2(manoObra * (t.pctTecnico / 100)) },
    {
      concepto: `Trabajo comercial (${100 - t.pctTecnico}%)`,
      monto: r2(manoObra * ((100 - t.pctTecnico) / 100)),
    },
  )

  const subtotal = r2(lineas.reduce((s, l) => s + l.monto, 0))
  const sumaAdicionales = r2(adicionales.reduce((s, a) => s + (a.monto || 0), 0))

  const natural = {
    utilidad: r2(subtotal * (t.pctGanancia / 100)),
  }
  const valorNetoNatural = r2(subtotal + natural.utilidad)
  const baseNatural = r2(valorNetoNatural + sumaAdicionales)
  // Se redondea cada impuesto y luego se suma, no al reves: sumar primero
  // y redondear al final mueve el total un centimo, y ese centimo es la
  // diferencia entre que la hoja de calculo cuadre o no.
  const igvNatural = r2(baseNatural * (t.pctIgv / 100))
  const rentaNatural = r2(baseNatural * (t.pctRenta / 100))
  const precioCalculado = r2(baseNatural + igvNatural + rentaNatural)

  /*
   * Si el precio se pone a mano, lo que cede es la ganancia, no los
   * costes ni los impuestos.
   *
   * Los materiales, la maquina y tus horas cuestan lo que cuestan: no
   * bajan porque tu cobres menos. Y el IGV y la renta son un porcentaje
   * de la base, asi que tienen que salir del precio nuevo hacia atras:
   *   precio = base * (1 + igv% + renta%)
   * De ahi la base, y lo que sobra por encima del coste es la ganancia,
   * que puede quedar en negativo. Ensenyarla en negativo es el aviso de
   * que estas vendiendo por debajo de lo que te cuesta.
   */
  const forzado = Number.isFinite(precioForzado) && (precioForzado ?? 0) > 0
  const precioFinal = forzado ? r2(precioForzado as number) : precioCalculado

  const baseImponible = forzado
    ? r2(precioFinal / (1 + t.pctIgv / 100 + t.pctRenta / 100))
    : baseNatural
  const igv = r2(baseImponible * (t.pctIgv / 100))
  const renta = r2(baseImponible * (t.pctRenta / 100))
  const valorNeto = r2(baseImponible - sumaAdicionales)
  const utilidad = forzado ? r2(valorNeto - subtotal) : natural.utilidad

  return {
    mezcla,
    lineas,
    grupos: {
      materiales: r2(
        material +
          material * (t.pctFallas / 100) +
          t.insumosTaller +
          (p.trabajo === 'impresion' ? 0 : tam.pinturas * unidades) +
          tam.packaging * unidades,
      ),
      luz: r2(electricidad),
      maquina: r2(depreciacion),
      trabajo: r2(manoObra),
    },
    subtotal,
    utilidad,
    valorNeto,
    adicionales: sumaAdicionales,
    baseImponible,
    igv,
    renta,
    precioFinal,
    precioCalculado,
    forzado,
    precioUnitario: r2(precioFinal / unidades),
  }
}
