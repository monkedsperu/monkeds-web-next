import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { getConfiguracion, getPedidoPorToken, getResenaDePedido } from '@/lib/datos'
import { imagen, soles } from '@/lib/formato'
import { claveDeBusqueda, conGuion, LARGO_CODIGO } from '@/lib/codigo'
import { waLink } from '@/lib/whatsapp'
import { etapasDe } from '@/lib/pedido'
import { comoVaLaEntrega } from '@/lib/entrega-pedido'
import { Icono } from '@/components/Iconos'
import { DejarResena } from '@/components/DejarResena'

export const metadata: Metadata = { title: 'Seguimiento de tu pedido', robots: { index: false } }

type Props = { params: Promise<{ token: string }> }

const fecha = (v?: string | null) =>
  v ? new Date(v).toLocaleDateString('es-PE', { day: '2-digit', month: 'short' }) : null

export default async function Seguimiento({ params }: Props) {
  const { token } = await params
  /*
   * Primero la forma, despues la base: pasa un codigo corto nuevo
   * (7F3K-2QXR, en cualquier caja y con o sin guion) y tambien un token
   * largo de los de antes, que sigue en los enlaces que ya se enviaron.
   */
  const clave = claveDeBusqueda(token)
  if (!clave) notFound()

  const [pedido, config] = await Promise.all([getPedidoPorToken(clave), getConfiguracion()])
  if (!pedido) notFound()

  // Si ya reseño, se la enseñamos en vez de volver a pedirsela.
  const resena = pedido.estado === 'entregado' ? await getResenaDePedido(pedido.id) : null

  const codigo = `MK-${String(pedido.id).padStart(4, '0')}`
  // El token de la cotizacion, si el pedido salio de una. Viene poblada
  // porque la consulta pide depth 2.
  const cot = typeof pedido.cotizacion === 'object' ? pedido.cotizacion : null
  const cotizacion = cot?.token ?? null
  /*
   * La foto de la pieza, que vive en la cotizacion de la que salio el
   * pedido. Viene poblada porque la consulta pide depth 2.
   *
   * Hasta que no hay un primer avance, esta pagina era solo una lista de
   * etapas apagadas: el cliente que acaba de pagar el adelanto abre su
   * enlace y no ve ni lo que compro. Con la foto de referencia al menos
   * reconoce su pieza desde el primer dia.
   */
  const foto = imagen(cot?.imagen, 'card', true)
  const entrega = comoVaLaEntrega(pedido)
  const etapas = etapasDe(pedido)
  const indiceActual = etapas.findIndex((e) => e.valor === pedido.estado)
  const cancelado = pedido.estado === 'cancelado'

  const avancesPorEtapa = new Map<string, typeof pedido.avances>()
  for (const a of pedido.avances ?? []) {
    const lista = avancesPorEtapa.get(a.etapa) ?? []
    lista.push(a)
    avancesPorEtapa.set(a.etapa, lista)
  }

  const wa = waLink(
    config.whatsapp,
    `Hola Monkeds, consulto por mi pedido ${codigo}.`,
  )

  return (
    <section className="seccion">
      <div className="contenedor" style={{ maxWidth: '860px' }}>
        <span className="ojo">Seguimiento</span>
        <h1 style={{ fontSize: 'var(--paso-3)', marginTop: '1rem' }}>
          Pedido {codigo}
        </h1>
        {/* El codigo de seguimiento, a la vista. Es con lo que vuelve a
            entrar desde monkeds.com/seguimiento el dia que el enlace se
            pierda entre los mensajes. */}
        {pedido.token?.length === LARGO_CODIGO && (
          <p className="segui__codigo">
            Tu código: <b>{conGuion(pedido.token)}</b>
            <span>Guárdalo. Con él entras desde «Ver mi pedido» sin buscar este enlace.</span>
          </p>
        )}
        <p style={{ color: 'var(--texto-suave)', marginTop: '.5rem' }}>
          {/* El nombre puede faltar si el presupuesto del que sale no lo
              tenia: mas vale un "Hola." seco que un "Hola ." con hueco. */}
          Hola{pedido.clienteNombre ? ` ${pedido.clienteNombre}` : ''}. Aquí ves en qué anda tu pieza. Vamos subiendo fotos
          desde el taller conforme avanzamos.
        </p>

        {foto && (
          <figure className="segui__foto">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={foto.src}
              srcSet={foto.srcSet}
              alt={foto.alt || pedido.items?.[0]?.descripcion || 'Tu pieza'}
              width={foto.width}
              height={foto.height}
            />
            <figcaption>Referencia de lo que estamos haciendo</figcaption>
          </figure>
        )}

        {pedido.items && pedido.items.length > 0 && (
          <ul className="segui__que">
            {pedido.items.map((it, i) => (
              <li key={i}>
                <span>
                  {it.descripcion}
                  {(it.cantidad ?? 1) > 1 && ` · ${it.cantidad} unidades`}
                </span>
                <b>{soles((it.cantidad ?? 1) * (it.precioUnit ?? 0))}</b>
              </li>
            ))}
          </ul>
        )}

        <div className="resumen" style={{ marginTop: '2rem' }}>
          <div>
            <div className="spec__k">Total</div>
            <div className="spec__v">{soles(pedido.total ?? 0)}</div>
          </div>
          <div>
            <div className="spec__k">Adelanto ({pedido.adelantoPct}%)</div>
            <div className="spec__v">{soles(pedido.adelantoMonto ?? 0)}</div>
          </div>
          <div>
            <div className="spec__k">Saldo</div>
            <div className="spec__v">{soles(pedido.saldo ?? 0)}</div>
          </div>
          <div>
            <div className="spec__k">Entrega</div>
            <div className="spec__v" style={{ textTransform: 'capitalize' }}>
              {pedido.entrega}
            </div>
          </div>
          {/* Lo primero que quiere saber quien abre esto cada semana. */}
          {entrega && (
            <div>
              <div className="spec__k">
                {entrega.tipo === 'vencida' ? 'Plazo' : 'Entrega estimada'}
              </div>
              <div className="spec__v">
                {entrega.tipo === 'sin-adelanto' && `${entrega.semanas} semanas`}
                {entrega.tipo === 'estimada' &&
                  entrega.fecha.toLocaleDateString('es-PE', { day: 'numeric', month: 'long' })}
                {/* Una fecha vencida en su propia pagina enfada mas que no
                    dar ninguna: se dice lo que pasa, no el dia que paso. */}
                {entrega.tipo === 'vencida' && 'Nos pasamos'}
              </div>
              {entrega.tipo === 'sin-adelanto' && (
                <div className="segui__fino">desde el adelanto</div>
              )}
              {entrega.tipo === 'vencida' && (
                <div className="segui__fino">te escribimos para darte una fecha nueva</div>
              )}
            </div>
          )}
          {pedido.tracking && (
            <div>
              <div className="spec__k">Tracking</div>
              <div className="spec__v">{pedido.tracking}</div>
            </div>
          )}
        </div>

        {cancelado ? (
          <p className="nota" style={{ marginTop: '2rem' }}>
            Este pedido figura como cancelado. Si crees que es un error, escríbenos.
          </p>
        ) : (
          <div className="linea-tiempo">
            {etapas.map((etapa, i) => {
              const hecha = i < indiceActual
              const ahora = i === indiceActual
              const avances = avancesPorEtapa.get(etapa.valor) ?? []
              return (
                <div
                  className={`etapa${hecha ? ' etapa--hecha' : ''}${ahora ? ' etapa--ahora' : ''}`}
                  key={etapa.valor}
                >
                  <div className="etapa__punto">{hecha && <Icono nombre="check" grosor={3} />}</div>
                  <div className="etapa__cuerpo">
                    <span className="etapa__t">{etapa.texto}</span>
                    {avances.map((a, k) => {
                      const img = imagen(a.foto, 'card')
                      return (
                        <div key={k}>
                          {a.nota && <span className="etapa__f">{a.nota}</span>}
                          {a.fecha && <span className="etapa__f"> · {fecha(a.fecha)}</span>}
                          {img && (
                            <div className="etapa__fotos">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={img.src} alt={img.alt || etapa.texto} loading="lazy" />
                            </div>
                          )}
                        </div>
                      )
                    })}
                    {ahora && avances.length === 0 && (
                      <span className="etapa__f">En eso estamos ahora mismo.</span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Con la pieza ya en su casa, el momento de preguntarle que tal.
            Si ya la dejo, se la enseñamos en vez de volver a pedirsela. */}
        {pedido.estado === 'entregado' &&
          (resena ? (
            <div className="resena__mia">
              <h3 className="resena__titulo">Tu reseña</h3>
              <p className="resena__estrellas" aria-label={`${resena.estrellas} de 5`}>
                {[1, 2, 3, 4, 5].map((i) => (
                  <Icono
                    key={i}
                    nombre={i <= resena.estrellas ? 'estrella' : 'estrellaVacia'}
                    grosor={1.6}
                  />
                ))}
              </p>
              {resena.texto && <blockquote className="resenas__texto">{resena.texto}</blockquote>}
              <p className="resena__estado">
                {resena.publicada
                  ? 'Está publicada en la web. Gracias de verdad.'
                  : 'La leemos antes de publicarla. Gracias de verdad.'}
              </p>
              {resena.respuesta && <p className="resenas__respuesta">{resena.respuesta}</p>}
            </div>
          ) : (
            <DejarResena token={pedido.token ?? token} />
          ))}

        <div className="hero__acciones" style={{ marginTop: '2rem' }}>
          <a className="btn btn--wa" href={wa} target="_blank" rel="noopener noreferrer">
            <Icono nombre="whatsapp" grosor={1.8} />
            Preguntar por este pedido
          </a>
          {/* La cotizacion que acepto: ahi estan el detalle y que incluye. */}
          {cotizacion && (
            <a className="btn btn--linea" href={`/cotizacion/${cotizacion}`}>
              Ver la cotización
            </a>
          )}
        </div>
      </div>
    </section>
  )
}
