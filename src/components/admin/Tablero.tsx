import Link from 'next/link'
import { getPayload } from 'payload'
import config from '@payload-config'
import { pagadoDe, resumirPedidos, type PedidoMin } from '@/lib/tablero'
import { cargaPorSemana, primerHueco, semanasPasadas, type TrabajoMin } from '@/lib/agenda'
import {
  A_MANO,
  SIN_ORIGEN,
  embudoPorCanal,
  motivosContados,
  type CotizacionMin,
  type SolicitudMin,
} from '@/lib/embudo'
import { rindePorTrabajo, type TrabajoRinde } from '@/lib/rinde'
import { agruparClientes, type PedidoCliente } from '@/lib/clientes'
import { demandaPorPieza, PARA_TIRADA, type InteresMin } from '@/lib/demanda'
import { waLink } from '@/lib/whatsapp'
import { conGuion } from '@/lib/codigo'

/**
 * Lo que hay que saber nada mas entrar.
 *
 * El panel abria en una lista de colecciones, que es un archivador: dice
 * donde esta todo y no dice que hacer. Esto responde las preguntas que se
 * hacen cada mañana: que esta esperandome, como va el dinero, que cabe en
 * las semanas que vienen y a quien hay que insistirle.
 *
 * Es un componente de servidor: pregunta a la base directamente, sin
 * pasar por la API ni esperar a que el navegador cargue nada.
 */

const soles = (n: number) => 'S/ ' + Math.round(n).toLocaleString('es-PE')
const horas = (n: number) => (Math.round(n * 10) / 10).toLocaleString('es-PE') + ' h'
const dia = (d: Date) => d.toLocaleDateString('es-PE', { day: 'numeric', month: 'short' })

/** Dias enteros desde una fecha hasta hoy. */
const diasDesde = (iso: string, hoy: Date) =>
  Math.floor((hoy.getTime() - new Date(iso).getTime()) / 86400000)

/** Una cotizacion sin respuesta se considera dormida a partir de aqui. */
const DIAS_DORMIDA = 7

export async function Tablero() {
  const payload = await getPayload({ config })
  const hoy = new Date()

  /*
   * Una consulta por coleccion y todo lo demas se cuenta aqui.
   *
   * Antes eran cuatro: un count de las nuevas, otro de las aceptadas y un
   * find de las enviadas. Ahora el embudo necesita las cotizaciones
   * completas de todos modos, y dos consultas con limites distintos sobre
   * la misma tabla acaban dandose numeros que no cuadran entre si. Un
   * tablero que se contradice es un tablero que no se mira.
   *
   * `select` deja fuera las lineas, las referencias y el detalle: de 5000
   * cotizaciones esto trae nueve columnas.
   */
  const [pedidos, solicitudes, cotizaciones, interesados, cfg, costos] = await Promise.all([
    // depth 2: el pedido trae su cotizacion y, dentro, su presupuesto,
    // que es donde esta el coste de produccion y las horas.
    payload.find({ collection: 'pedidos', limit: 500, depth: 2, overrideAccess: true }),
    payload.find({
      collection: 'solicitudes',
      limit: 5000,
      depth: 0,
      overrideAccess: true,
      select: { origen: true, estado: true },
    }),
    payload.find({
      collection: 'cotizaciones',
      // Ascendente: la dormida mas vieja sale arriba de la lista.
      sort: 'updatedAt',
      limit: 5000,
      depth: 0,
      overrideAccess: true,
      select: {
        cliente: true,
        clienteWhatsapp: true,
        titulo: true,
        token: true,
        total: true,
        estado: true,
        updatedAt: true,
        solicitud: true,
        motivo: true,
      },
    }),
    /* depth 1 para que venga el titulo de la pieza y no un numero suelto.
       Es la unica consulta del tablero que necesita poblar algo. */
    payload.find({
      collection: 'interesados',
      limit: 2000,
      depth: 1,
      overrideAccess: true,
      select: { pieza: true, avisado: true },
    }),
    payload.findGlobal({ slug: 'configuracion', depth: 0 }),
    payload.findGlobal({ slug: 'costos', depth: 0 }),
  ])

  const sinResponder = solicitudes.docs.filter((s) => s.estado === 'nueva').length
  const enviadas = cotizaciones.docs.filter((c) => c.estado === 'enviada')
  const aceptadas = cotizaciones.docs.filter((c) => c.estado === 'aceptada')

  const filas: (PedidoMin &
    TrabajoMin &
    Pick<TrabajoRinde, 'tamano' | 'trabajo'> & {
      cliente: string
      pieza: string
      whatsapp?: string | null
      creado?: string | null
    })[] = pedidos.docs.map(
    (p) => {
      const cot = typeof p.cotizacion === 'object' ? p.cotizacion : null
      const presu = cot && typeof cot.presupuesto === 'object' ? cot.presupuesto : null
      /* Las horas del presupuesto son por unidad: el costeo las multiplica
         por la cantidad y aqui tambien, o un encargo de cinco figuras
         ocuparia la agenda como si fuera una. */
      const unidades = Math.max(1, presu?.cantidad || 1)
      const cliente = p.clienteNombre ?? 'Sin nombre'
      return {
        id: p.id as number,
        cliente,
        pieza: p.items?.[0]?.descripcion ?? 'Sin detalle',
        etiqueta: `MK-${String(p.id).padStart(4, '0')} · ${cliente}`,
        estado: p.estado,
        whatsapp: p.clienteWhatsapp,
        creado: p.createdAt,
        /* Del presupuesto: con que se compara el rinde de una hora. Sin
           presupuesto detras no hay ni horas ni coste, asi que el pedido
           no se puede medir y la tabla lo dice en vez de omitirlo. */
        tamano: presu?.tamano,
        trabajo: presu?.trabajo,
        total: p.total,
        pagos: p.pagos,
        fechaEntrega: p.fechaEntrega,
        igv: cot?.igv,
        renta: null,
        coste: presu?.subtotal,
        horasMano: (presu?.horasTrabajo ?? 0) * unidades,
        horasMaquina: ((presu?.horasResina ?? 0) + (presu?.horasFilamento ?? 0)) * unidades,
      }
    },
  )

  const r = resumirPedidos(filas, hoy)
  const abiertos = filas.filter((f) => f.estado !== 'entregado' && f.estado !== 'cancelado')
  const mes = hoy.toLocaleDateString('es-PE', { month: 'long' })

  // ── La agenda ──────────────────────────────────────────────────────────
  const cap = {
    mano: cfg.horasManoSemana ?? 25,
    maquina: cfg.horasMaquinaSemana ?? 100,
  }
  const semanas = cargaPorSemana(filas, 10, hoy)
  const pasadas = semanasPasadas(semanas, cap)
  /* El hueco para un encargo tipico. No es una prediccion: es la regla de
     "si te lo piden hoy, desde cuando puedes empezar". */
  const hueco = primerHueco(semanas, 1, 1, cap)
  /* Las barras se miden contra el pico de cada escala, nunca por debajo de
     la capacidad: con el taller vacio la barra no debe salir llena. */
  const techoMano = Math.max(cap.mano, ...semanas.map((s) => s.mano))
  const techoMaq = Math.max(cap.maquina, ...semanas.map((s) => s.maquina))

  // ── Cotizaciones dormidas ──────────────────────────────────────────────
  const dormidas = enviadas
    .map((c) => ({ ...c, dias: diasDesde(c.updatedAt as string, hoy) }))
    .filter((c) => c.dias >= DIAS_DORMIDA)

  /* De las que llegaron a salir, cuantas cerraron. Las que siguen en
     borrador no cuentan: todavia no se le pregunto a nadie. */
  const decididas = aceptadas.length + enviadas.length
  const cierre = decididas ? Math.round((aceptadas.length / decididas) * 100) : null

  // ── De donde vienen ────────────────────────────────────────────────────
  const embudo = embudoPorCanal(
    solicitudes.docs as SolicitudMin[],
    cotizaciones.docs as CotizacionMin[],
  )
  const motivos = motivosContados(cotizaciones.docs as CotizacionMin[])
  /* Las barras se miden contra el canal que mas vendio. El max(1) es para
     no dividir por cero cuando todavia no vendiste nada por la web. */
  const topCanal = Math.max(1, ...embudo.map((f) => f.vendido))

  // ── Que trabajo te paga mejor la hora ──────────────────────────────────
  const rinde = rindePorTrabajo(filas as TrabajoRinde[])
  /* Lo que tienes configurado que vale tu hora, para comparar. Es un coste
     de entrada en el presupuesto, no un resultado: la tabla dice si de
     verdad la estas cobrando. */
  const tuHora = costos.pagoPorHora ?? null
  const topHora = Math.max(1, ...rinde.filas.map((f) => f.porHora))

  // ── Quien ya te compro ─────────────────────────────────────────────────
  const clientes = agruparClientes(
    filas.map(
      (f): PedidoCliente => ({
        whatsapp: f.whatsapp,
        nombre: f.cliente,
        estado: f.estado,
        pagado: pagadoDe(f),
        creado: f.creado,
      }),
    ),
    hoy,
  )
  /* Los de arriba por lo que dejaron. Doce caben de un vistazo; con la
     lista entera esto deja de ser una lista de a quien escribirle hoy y
     se convierte en otro archivador. */
  const recompra = clientes.filas.slice(0, 12)

  // ── Lo que te estan pidiendo ───────────────────────────────────────────
  const demanda = demandaPorPieza(interesados.docs as InteresMin[])

  const dato = (k: string, v: string, nota?: string) => (
    <div className="mk-tablero__dato" key={k}>
      <span className="mk-tablero__k">{k}</span>
      <span className="mk-tablero__v">{v}</span>
      {nota && <span className="mk-tablero__n">{nota}</span>}
    </div>
  )

  return (
    <div className="mk-tablero">
      <h2>Te está esperando</h2>
      <div className="mk-tablero__fila">
        <Link href="/admin/collections/solicitudes?where[estado][equals]=nueva">
          {dato('Peticiones sin responder', String(sinResponder))}
        </Link>
        <Link href="/admin/collections/cotizaciones?where[estado][equals]=enviada">
          {dato('Cotizaciones sin respuesta', String(enviadas.length))}
        </Link>
        <Link href="/admin/collections/pedidos">{dato('Piezas en el taller', String(r.enTaller))}</Link>
        <Link href="/admin/collections/pedidos">
          {dato('Esperando el adelanto', String(r.sinAdelanto))}
        </Link>
        {r.atrasados > 0 && (
          <Link className="mk-tablero__alarma" href="/admin/collections/pedidos">
            {dato('Con el plazo pasado', String(r.atrasados), 'escríbeles tú antes')}
          </Link>
        )}
      </div>

      <h2>Qué puedes prometer</h2>
      <div className="mk-tablero__fila">
        {dato(
          'Primera fecha que puedes prometer',
          hueco.fecha ? dia(hueco.fecha) : 'más de 10 semanas',
          hueco.hayCola
            ? `antes no te cabe · son ${hueco.semanas} semanas`
            : 'esta misma semana tienes sitio',
        )}
        {dato('Tu semana', horas(cap.mano), 'Configuración → Taller')}
        {dato('Tus horas comprometidas', horas(semanas.reduce((a, s) => a + s.mano, 0)), 'en 10 semanas')}
        {pasadas > 0 && (
          <div className="mk-tablero__alarma">
            {dato(
              pasadas === 1 ? 'Semana pasada de carga' : 'Semanas pasadas de carga',
              String(pasadas),
              'prometiste más de lo que cabe',
            )}
          </div>
        )}
      </div>

      <div className="mk-agenda">
        <div className="mk-agenda__grafico">
          {/* Lo que cabe en tu semana, de lado a lado. */}
          <div
            className="mk-agenda__tope"
            style={{ bottom: `${(cap.mano / techoMano) * 100}%` }}
          >
            <span>{horas(cap.mano)}</span>
          </div>
          {semanas.map((s, i) => {
            const sobra = s.mano > cap.mano || s.maquina > cap.maquina
            const lista = [...new Set(s.trabajos)]
            return (
              <div
                className={`mk-agenda__col${sobra ? ' mk-agenda__col--sobra' : ''}`}
                key={i}
                title={
                  lista.length
                    ? `${horas(s.mano)} tuyas y ${horas(s.maquina)} de impresora\n\n${lista.join('\n')}`
                    : 'Semana libre'
                }
              >
                <span className="mk-agenda__horas">{Math.round(s.mano)}</span>
                <div className="mk-agenda__barras">
                  <div
                    className="mk-agenda__barra"
                    style={{ height: `${(s.mano / techoMano) * 100}%` }}
                  />
                  <div
                    className="mk-agenda__barra mk-agenda__barra--maq"
                    style={{ height: `${(s.maquina / techoMaq) * 100}%` }}
                  />
                </div>
              </div>
            )
          })}
        </div>
        <div className="mk-agenda__dias">
          {semanas.map((s, i) => (
            <span key={i}>{dia(s.inicio)}</span>
          ))}
        </div>
      </div>
      <p className="mk-tablero__pie">
        La barra oscura son tus horas, la clara las de impresora, repartidas entre hoy y la fecha
        de entrega de cada pedido. La línea es lo que cabe en tu semana. Las horas salen de{' '}
        <b>horas de trabajo</b>, <b>horas de resina</b> y <b>horas de FDM</b> del presupuesto, por
        la cantidad: un pedido que no venga de un presupuesto no ocupa agenda, aunque sí trabajo.
      </p>

      {dormidas.length > 0 && (
        <>
          <h2>Cotizaciones dormidas</h2>
          <p className="mk-tablero__pie">
            Enviadas hace más de {DIAS_DORMIDA} días y sin respuesta. Lo caro —mirar la pieza,
            calcular, escribir— ya lo hiciste: esto es lo más barato que puedes vender hoy.
            {cierre !== null && ` De las que mandaste, cierras el ${cierre}%.`}
          </p>
          <table className="mk-tablero__tabla">
            <thead>
              <tr>
                <th>Cotización</th>
                <th>Total</th>
                <th>Sin respuesta</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {dormidas.map((c) => {
                const mensaje =
                  `Hola${c.cliente ? ` ${c.cliente}` : ''}, ¿pudiste ver la cotización de ` +
                  `${c.titulo ?? 'tu pieza'}? Si quieres le damos una vuelta al precio o al plazo.` +
                  (c.token ? `\n\nTu código: ${conGuion(c.token)}` : '')
                return (
                  <tr key={c.id}>
                    <td>
                      <Link href={`/admin/collections/cotizaciones/${c.id}`}>
                        {c.cliente || 'Sin nombre'}
                      </Link>
                      <small>{c.titulo ?? 'Sin título'}</small>
                    </td>
                    <td>{soles(c.total ?? 0)}</td>
                    <td>{c.dias} días</td>
                    <td>
                      {c.clienteWhatsapp && (
                        <a
                          href={waLink(c.clienteWhatsapp, mensaje)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn--style-secondary btn--size-small"
                          style={{ margin: 0, whiteSpace: 'nowrap' }}
                        >
                          Insistir
                        </a>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </>
      )}

      {demanda.filas.length > 0 && (
        <>
          <h2>Lo que te están pidiendo</h2>
          <p className="mk-tablero__pie">
            Gente que dejó su WhatsApp en una pieza que todavía no existe. Preparar el modelo
            cuesta lo mismo para uno que para ocho, así que a partir de <b>{PARA_TIRADA}</b> una
            tirada corta se paga sola aunque la mitad se arrepienta: el modelo se prepara una vez
            y se cobra varias.
          </p>
          <table className="mk-tablero__tabla">
            <thead>
              <tr>
                <th>Pieza</th>
                <th>Esperando</th>
                <th>Sin avisar</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {demanda.filas.map((f) => (
                <tr key={f.pieza}>
                  <td>
                    <Link href={`/admin/collections/piezas/${f.pieza}`}>{f.titulo}</Link>
                    {f.lista && <small>ya hay para tirada</small>}
                  </td>
                  <td>{f.cuantos}</td>
                  <td>{f.sinAvisar || '—'}</td>
                  <td>
                    <Link
                      href={`/admin/collections/interesados?where[pieza][equals]=${f.pieza}`}
                      className="btn btn--style-secondary btn--size-small"
                      style={{ margin: 0, whiteSpace: 'nowrap' }}
                    >
                      Ver quiénes
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mk-tablero__pie">
            {demanda.listas > 0 ? (
              <>
                <b>
                  {demanda.listas === 1
                    ? 'Una pieza ya tiene cola suficiente'
                    : `${demanda.listas} piezas ya tienen cola suficiente`}
                  .
                </b>{' '}
                Para abrirla: marca <b>Edición numerada</b> en la pieza, pon cuántas vas a hacer,
                y escríbele a la lista antes de empezar.
              </>
            ) : (
              <>
                Todavía ninguna junta {PARA_TIRADA}. El botón sale solo en las piezas que no se
                pueden llevar hoy —a cotizar, por encargo, o en stock sin unidades—, así que
                cuantas más fichas tengas publicadas, más rápido se llena esto.
              </>
            )}
          </p>
        </>
      )}

      <h2>El dinero</h2>
      <div className="mk-tablero__fila">
        {dato('Cobrado en ' + mes, soles(r.cobradoMes))}
        {dato('Falta por cobrar', soles(r.porCobrar), 'de lo que sigue abierto')}
        {cierre !== null && dato('Cierras', `${cierre}%`, 'de las cotizaciones que mandas')}
      </div>

      <h2>Lo que tienes en marcha</h2>
      <div className="mk-tablero__fila">
        {dato('Venta', soles(r.ventaAbierta))}
        {dato('Cuesta hacerlo', soles(r.costeAbierto))}
        {dato('Ganancia', soles(r.gananciaAbierta), `${r.margen}% de la venta`)}
      </div>
      <p className="mk-tablero__pie">
        La ganancia descuenta el coste y los impuestos: el IGV y la renta se cobran al cliente
        pero se le entregan a SUNAT, no son tuyos. Un pedido que no venga de un presupuesto suma
        en la venta pero no en el coste, así que el margen sale mejor de lo que es.
      </p>

      {abiertos.length > 0 && (
        <table className="mk-tablero__tabla">
          <thead>
            <tr>
              <th>Pedido</th>
              <th>Estado</th>
              <th>Total</th>
              <th>Pagado</th>
              <th>Coste</th>
            </tr>
          </thead>
          <tbody>
            {abiertos.map((p) => (
              <tr key={p.id}>
                <td>
                  <Link href={`/admin/collections/pedidos/${p.id}`}>
                    MK-{String(p.id).padStart(4, '0')} · {p.cliente}
                  </Link>
                  <small>{p.pieza}</small>
                </td>
                <td>{p.estado}</td>
                <td>{soles(p.total ?? 0)}</td>
                <td>{soles(pagadoDe(p))}</td>
                <td>{p.coste ? soles(p.coste) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {(rinde.filas.length > 0 || rinde.sinMedir > 0) && (
        <>
          <h2>Qué trabajo te paga mejor la hora</h2>
          <p className="mk-tablero__pie">
            De los entregados, lo que quedó en tu bolsillo por cada hora de <b>tu</b> mano. La
            impresora te da cien horas por semana y tus manos veinticinco: esas veinticinco son
            todo lo que tienes para vender, así que lo que importa no es qué encargo te dejó más
            dinero, sino cuál te lo dejó más rápido.
          </p>
          {rinde.filas.length > 0 && (
            <table className="mk-tablero__tabla">
              <thead>
                <tr>
                  <th>Pedido</th>
                  <th>Qué fue</th>
                  <th>Tus horas</th>
                  <th>Te quedó</th>
                  <th>Por hora</th>
                </tr>
              </thead>
              <tbody>
                {rinde.filas.map((f) => (
                  <tr key={f.id}>
                    <td>
                      <Link href={`/admin/collections/pedidos/${f.id}`}>{f.etiqueta}</Link>
                      <small>{f.pieza}</small>
                    </td>
                    <td>{f.que}</td>
                    <td>{horas(f.horasMano)}</td>
                    <td>{soles(f.quedo)}</td>
                    <td>
                      {soles(f.porHora)}
                      {rinde.filas.length > 1 && (
                        <div className="mk-tablero__barra">
                          {/* En negativo no hay barra que dibujar: ese trabajo
                              no te pago la hora, te la costo. */}
                          <div
                            style={{ width: `${Math.max(0, (f.porHora / topHora) * 100)}%` }}
                          />
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p className="mk-tablero__pie">
            {rinde.mediana !== null && (
              <>
                En un trabajo normal te quedan <b>{soles(rinde.mediana)}</b> por hora.
                {tuHora !== null && (
                  <>
                    {' '}
                    Tienes configurado que tu hora cuesta {soles(tuHora)}, que es lo que metes en
                    el presupuesto;{' '}
                    {rinde.mediana >= tuHora
                      ? `esta columna dice lo que de verdad te queda encima de eso.`
                      : `por debajo de eso el taller te está saliendo más caro de lo que cobras.`}
                  </>
                )}{' '}
              </>
            )}
            Es la mediana y no el promedio a propósito: un encargo redondo levanta el promedio y
            hace creer que el taller entero rinde así.
            {rinde.sinMedir > 0 && (
              <>
                {' '}
                Hay {rinde.sinMedir}{' '}
                {rinde.sinMedir === 1 ? 'entregado que no se puede medir' : 'entregados que no se pueden medir'}
                : sin presupuesto detrás no hay horas ni coste, y sin eso no se sabe si valió la
                pena.
              </>
            )}
          </p>
        </>
      )}

      {embudo.length > 0 && (
        <>
          <h2>De dónde vienen tus clientes</h2>
          <p className="mk-tablero__pie">
            Cada consulta de la web guarda la campaña o la página de la que llegó, y esto la
            sigue hasta el final. <b>Mira la última columna, no la primera:</b> el canal que te
            manda más mensajes casi nunca es el que te deja más soles, y tu tiempo es lo único
            que no puedes comprar.
          </p>
          <table className="mk-tablero__tabla">
            <thead>
              <tr>
                <th>Canal</th>
                <th>Consultas</th>
                <th>Cotizadas</th>
                <th>Cerradas</th>
                <th>Cierra</th>
                <th>Te dejó</th>
              </tr>
            </thead>
            <tbody>
              {embudo.map((f) => (
                <tr key={f.canal}>
                  <td>{f.canal}</td>
                  <td>{f.consultas || '—'}</td>
                  <td>{f.cotizadas}</td>
                  <td>{f.cerradas}</td>
                  <td>{f.cierre === null ? '—' : f.cierre + '%'}</td>
                  <td>
                    {soles(f.vendido)}
                    {embudo.length > 1 && (
                      <div className="mk-tablero__barra">
                        <div style={{ width: `${(f.vendido / topCanal) * 100}%` }} />
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mk-tablero__pie">
            <b>{SIN_ORIGEN}</b> suele ser la fila más gorda y no es un fallo: WhatsApp borra de
            dónde viene el enlace. <b>{A_MANO}</b> son las que escribiste tú sin que la consulta
            pasara por el formulario. Para separar una campaña del resto, mándala con la
            dirección <code>monkeds.com/cotizar?utm_source=instagram&amp;utm_campaign=navidad</code>{' '}
            y aparecerá sola en esta tabla.
          </p>
        </>
      )}

      {(motivos.filas.length > 0 || motivos.sinMotivo > 0) && (
        <>
          <h2>Por qué se te caen</h2>
          {motivos.filas.length > 0 && (
            <table className="mk-tablero__tabla">
              <thead>
                <tr>
                  <th>Motivo</th>
                  <th>Veces</th>
                  <th>Dejaste de vender</th>
                </tr>
              </thead>
              <tbody>
                {motivos.filas.map((f) => (
                  <tr key={f.motivo}>
                    <td>{f.motivo}</td>
                    <td>{f.cuantas}</td>
                    <td>{soles(f.perdido)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p className="mk-tablero__pie">
            Cada motivo apunta a un arreglo distinto: si manda <b>le pareció caro</b>, el
            problema es el valor que enseñas antes del número; si manda <b>lo quería antes</b>,
            es la agenda de arriba; si manda <b>nunca respondió</b>, es lo que tardas en
            contestar.
            {motivos.sinMotivo > 0 && (
              <>
                {' '}
                Hay{' '}
                <Link href="/admin/collections/cotizaciones?where[estado][equals]=rechazada">
                  {motivos.sinMotivo}{' '}
                  {motivos.sinMotivo === 1 ? 'rechazada sin motivo' : 'rechazadas sin motivo'}
                </Link>
                : marcarlo es un clic en la cotización, y con la mitad de las pérdidas sin
                explicar esta tabla apunta al arreglo equivocado.
              </>
            )}
          </p>
        </>
      )}

      {clientes.cuantos > 0 && (
        <>
          <h2>Tus clientes</h2>
          <div className="mk-tablero__fila">
            {dato('Te han comprado', String(clientes.cuantos), 'personas distintas')}
            {dato(
              'Volvieron',
              `${clientes.repiten}`,
              clientes.cuantos
                ? `${Math.round((clientes.repiten / clientes.cuantos) * 100)}% de ellas`
                : undefined,
            )}
          </div>
          <p className="mk-tablero__pie">
            La segunda venta es la barata: a esta gente ya no hay que convencerla de que pagar
            por una figura hecha a mano tiene sentido, y ya sabe cómo trabajas.{' '}
            <b>Mira la última columna:</b> el que compró hace ocho meses no se fue enojado, se
            fue y nadie le volvió a escribir.
          </p>
          <table className="mk-tablero__tabla">
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Pedidos</th>
                <th>Te dejó</th>
                <th>Sin volver</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {recompra.map((f) => (
                <tr key={f.clave}>
                  <td>
                    {f.nombre}
                    {f.pedidos > 1 && <small>repitió {f.pedidos} veces</small>}
                  </td>
                  <td>{f.pedidos}</td>
                  <td>{soles(f.gastado)}</td>
                  <td>{f.diasSinVolver === null ? '—' : `${f.diasSinVolver} días`}</td>
                  <td>
                    {f.whatsapp && (
                      <a
                        href={waLink(
                          f.whatsapp,
                          `Hola${f.nombre !== 'Sin nombre' ? ` ${f.nombre}` : ''}, soy de Monkeds. ` +
                            `¿Cómo quedó la pieza? Si estás pensando en la siguiente, escríbeme y la vemos.`,
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn--style-secondary btn--size-small"
                        style={{ margin: 0, whiteSpace: 'nowrap' }}
                      >
                        Escríbele
                      </a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mk-tablero__pie">
            Se agrupan por número de WhatsApp, que es lo único que identifica a un cliente aquí:
            no hay cuentas ni registro, y no hacen falta. &quot;Te dejó&quot; es lo que de verdad
            pagó —la suma de sus pagos—, no lo que decía el pedido.
            {clientes.cuantos > recompra.length &&
              ` Salen los ${recompra.length} que más te dejaron, de ${clientes.cuantos}.`}
            {clientes.sinNumero > 0 &&
              ` Hay ${clientes.sinNumero} ${
                clientes.sinNumero === 1 ? 'pedido sin número' : 'pedidos sin número'
              } de WhatsApp: esos no se pueden juntar con nadie.`}
          </p>
        </>
      )}
    </div>
  )
}
