import { readFile } from 'fs/promises'
import path from 'path'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { getPayload } from 'payload'
import config from '@payload-config'
import { getConfiguracion } from '@/lib/datos'
import { claveDeBusqueda } from '@/lib/codigo'
import { conGuion, LARGO_CODIGO } from '@/lib/codigo'
import { solesExacto, telefono } from '@/lib/formato'
import { BotonImprimir } from '@/components/BotonImprimir'
import { AceptarCotizacion } from '@/components/AceptarCotizacion'

/**
 * La cotizacion que ve el cliente, hecha para imprimirse en PDF.
 *
 * Solo sale lo que le compete: qué es, la ficha de la pieza, cuánto cuesta
 * con el IGV desglosado, en cuánto tiempo, qué incluye y cómo pagar. Ni
 * gramos, ni horas, ni márgenes, ni el coste de producción.
 *
 * Cabe en una hoja: la ficha va al lado del precio y lo que incluye al lado
 * de cómo pagar, en dos columnas. Si una de las dos mitades no tiene nada
 * que decir, la otra pasa a ocupar el ancho entero en vez de quedarse a
 * media hoja.
 *
 * Esta página consulta la colección saltándose el control de acceso porque
 * el token hace de llave; por eso los campos se eligen a mano uno por uno
 * en lugar de volcar el documento.
 */

export const metadata: Metadata = { robots: { index: false, follow: false } }

const BASES: Record<string, string> = {
  peana: 'Peana simple',
  tematica: 'Peana temática',
  escenario: 'Escenario',
  diorama: 'Diorama',
}
const ACABADOS: Record<string, string> = {
  basico: 'Básico — colores planos y sellado mate',
  medio: 'Medio — aerógrafo, luces y sombras',
  premium: 'Premium — capas translúcidas y desgastes',
}
const ENVIOS: Record<string, string> = {
  lima: 'Lima, tarifa plana',
  provincia: 'Provincia, Olva a agencia',
  recojo: 'Recojo en el taller o en feria',
}

export default async function Cotizacion({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  /*
   * El token viaja por la URL, asi que lo primero es darle forma: pasa
   * tanto un codigo corto nuevo (7F3K-2QXR, en cualquier caja y con o sin
   * guion) como un token largo de los de antes. Lo que no tenga forma de
   * ninguno de los dos no llega a tocar la base.
   */
  const clave = claveDeBusqueda(token)
  if (!clave) notFound()

  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'cotizaciones',
    where: { token: { equals: clave } },
    limit: 1,
    depth: 1,
    overrideAccess: true,
  })
  const p = docs[0]
  if (!p) notFound()

  const [costos, cfg] = await Promise.all([
    payload.findGlobal({ slug: 'costos' }),
    getConfiguracion(),
  ])

  /*
   * Solo lo que diga la cotizacion. La lista por defecto se copia al
   * crearla, asi que si aqui no hay nada es porque se borro a proposito:
   * resucitarla desde el global seria desoir al que la borro.
   */
  const puntos = p.incluye?.map((x) => x.punto) ?? []
  const hecho = new Date(p.updatedAt)
  const vence = new Date(hecho)
  vence.setDate(vence.getDate() + (costos.validezDias ?? 15))
  const fecha = (d: Date) =>
    d.toLocaleDateString('es-PE', { day: 'numeric', month: 'long', year: 'numeric' })

  const isotipo = await readFile(path.join(process.cwd(), 'public', 'isotipo.svg'), 'utf8')
    .then((t) => t.replace(/<\?xml[\s\S]*?\?>/, ''))
    .catch(() => '')

  const imagen = typeof p.imagen === 'object' && p.imagen ? p.imagen : null
  const qr = typeof cfg.yapeQR === 'object' && cfg.yapeQR ? cfg.yapeQR : null
  const numero = String(p.id).padStart(4, '0')

  // La ficha: solo las filas que tienen algo. Un presupuesto lleno de
  // "Escala: —" parece descuidado.
  const ficha: [string, string][] = []
  if (p.escala && p.escala !== 'otra') ficha.push(['Escala', p.escala])
  if (p.alturaCm) ficha.push(['Alto total', `${p.alturaCm} cm`])
  if ((p.personajes ?? 1) > 1) ficha.push(['Personajes', String(p.personajes)])
  if (p.base) ficha.push(['Base', BASES[p.base] ?? p.base])
  if (p.acabado) ficha.push(['Acabado', ACABADOS[p.acabado] ?? p.acabado])
  if (p.piezasIntercambiables) {
    ficha.push(['Piezas intercambiables', `${p.piezasIntercambiables} de repuesto`])
  }
  if ((p.cantidad ?? 1) > 1) ficha.push(['Unidades', String(p.cantidad)])
  if (p.envio) ficha.push(['Entrega', ENVIOS[p.envio] ?? p.envio])

  // Solo si se le quiere enseñar: el mismo texto sirve de apunte interno.
  const nota = p.nota && p.notaVisible !== false ? p.nota : null
  const lineas = p.lineas ?? []
  const subtotal = p.subtotal ?? 0
  const igv = p.igv ?? 0
  const total = p.total ?? 0

  const hayPagos = Boolean(cfg.yapeNumero || cfg.banco)
  // Dos columnas solo cuando hay dos cosas que poner una al lado de la otra.
  const cols = (dos: boolean) => (dos ? 'presu__cols' : undefined)

  return (
    <main className="presu">
      <header className="presu__top">
        <div className="presu__identidad">
          {isotipo && (
            <span className="presu__iso" dangerouslySetInnerHTML={{ __html: isotipo }} />
          )}
          <div>
            <div className="presu__marca">MONKEDS</div>
            <p className="presu__sub">Figuras de colección hechas a mano · Breña, Lima</p>
          </div>
        </div>
        <div className="presu__meta">
          <div>
            Cotización <b>N.º {numero}</b>
          </div>
          <div>{fecha(hecho)}</div>
          <div className="presu__vence">Válido hasta el {fecha(vence)}</div>
          {/* El codigo, por escrito y en el papel que se guarda: es con lo
              que vuelve a entrar desde /seguimiento si pierde el enlace. */}
          {p.token?.length === LARGO_CODIGO && (
            <div className="presu__codigo">
              Código <b>{conGuion(p.token)}</b>
            </div>
          )}
        </div>
      </header>

      <section className="presu__obra">
        {imagen?.url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="presu__foto" src={imagen.url} alt={imagen.alt ?? p.titulo} />
        )}
        <div>
          {p.cliente && (
            <p className="presu__para">
              Para <b>{p.cliente}</b>
            </p>
          )}
          <h1>{p.titulo}</h1>
          {p.descripcion && <p className="presu__desc">{p.descripcion}</p>}
        </div>
      </section>

      <div className={cols(ficha.length > 0)}>
        {ficha.length > 0 && (
          <section>
            <h2 className="presu__h2">La pieza</h2>
            <table className="presu__ficha">
              <tbody>
                {ficha.map(([k, v]) => (
                  <tr key={k}>
                    <th>{k}</th>
                    <td>{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        <section>
          <h2 className="presu__h2">El precio</h2>
          <table className="presu__cuenta">
            <tbody>
              {lineas.map((e, i) => (
                <tr key={i}>
                  <td>{e.concepto}</td>
                  <td>{solesExacto(e.monto ?? 0)}</td>
                </tr>
              ))}
              {/*
                El ajuste, como una linea mas.
                Sin esto las lineas sumaban una cosa y el total decia otra,
                sin nada que explicara la diferencia: con un descuento de
                S/ 30, la cuenta de arriba daba 429.51 y abajo ponia
                399.51. Un cliente que suma -y suman- pregunta, y con
                razon. Se pinta desde el campo en vez de guardarse como
                linea para que cambiar el ajuste lo cambie aqui tambien.
              */}
              {Boolean(p.ajuste) && (
                <tr>
                  <td>{(p.ajuste ?? 0) < 0 ? 'Descuento' : 'Ajuste'}</td>
                  {/* El signo delante del simbolo: "- S/ 30.00" se lee, y
                      "S/ -30.00" hay que descifrarlo. */}
                  <td>
                    {(p.ajuste ?? 0) < 0 ? '- ' : ''}
                    {solesExacto(Math.abs(p.ajuste ?? 0))}
                  </td>
                </tr>
              )}
              {/* Subtotal e IGV se sacan del total hacia atras, asi que las
                  tres cifras cuadran entre si. Antes no cuadraban: la
                  diferencia era la renta, un impuesto del taller que el
                  cliente no tiene por que pagar ni entender, y quien sumaba
                  no le salia la cuenta. */}
              <tr className="presu__cuenta-sub">
                <td>Subtotal sin IGV</td>
                <td>{solesExacto(subtotal)}</td>
              </tr>
              <tr>
                <td>IGV ({p.pctIgv ?? 18}%)</td>
                <td>{solesExacto(igv)}</td>
              </tr>
            </tbody>
          </table>
        </section>
      </div>

      <section className="presu__precio">
        <div>
          <div className="presu__k">Total a pagar</div>
          <div className="presu__v">{solesExacto(total)}</div>
          <div className="presu__k">
            IGV incluido
            {(p.cantidad ?? 1) > 1 && ` · ${solesExacto(p.precioUnitario ?? 0)} por unidad`}
          </div>
        </div>
        <div className="presu__plazo">
          <div className="presu__k">Entrega</div>
          <div className="presu__pv">{p.semanas ?? 4} semanas</div>
          <div className="presu__k">desde el adelanto</div>
        </div>
      </section>

      <div className={cols((puntos.length > 0 || Boolean(nota)) && hayPagos)}>
        {(puntos.length > 0 || nota) && (
          <section>
            {puntos.length > 0 && (
              <>
                <h2 className="presu__h2">Qué incluye</h2>
                <ul className="presu__lista">
                  {puntos.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              </>
            )}
            {/* Pequeña y colgando de la lista, no como seccion propia: de
                seccion rompia la rejilla de dos columnas y empujaba "Como
                pagar" a una fila para el solo. */}
            {nota && <p className="presu__nota">{nota}</p>}
          </section>
        )}

        {hayPagos && (
          <section>
            <h2 className="presu__h2">Cómo pagar</h2>
            <div className="presu__pagos">
              {cfg.yapeNumero && (
                <div className="presu__pago">
                  <div>
                    <div className="presu__pago-k">Yape</div>
                    <div className="presu__pago-v">{telefono(cfg.yapeNumero)}</div>
                    {cfg.yapeTitular && <div className="presu__fino">{cfg.yapeTitular}</div>}
                  </div>
                  {/* El QR vale más que el número: se escanea y ya. */}
                  {qr?.url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img className="presu__qr" src={qr.url} alt="Código QR de Yape de Monkeds" />
                  )}
                </div>
              )}
              {cfg.banco && (
                <div className="presu__pago">
                  <div>
                    <div className="presu__pago-k">Transferencia · {cfg.banco}</div>
                    <dl className="presu__cuentas">
                      {cfg.cuenta && (
                        <>
                          <dt>Cuenta</dt>
                          <dd>{cfg.cuenta}</dd>
                        </>
                      )}
                      {cfg.cci && (
                        <>
                          <dt>CCI</dt>
                          <dd>{cfg.cci}</dd>
                        </>
                      )}
                      {cfg.bancoTitular && (
                        <>
                          <dt>Titular</dt>
                          <dd>{cfg.bancoTitular}</dd>
                        </>
                      )}
                    </dl>
                    <p className="presu__fino">El CCI es el que necesitas desde otro banco.</p>
                  </div>
                </div>
              )}
            </div>
            {costos.condiciones && <p className="presu__cond">{costos.condiciones}</p>}
          </section>
        )}
      </div>

      <footer className="presu__pie">
        <p>
          <b>Monkeds</b> · WhatsApp {telefono(cfg.whatsapp)} · monkeds.com
          {cfg.razonSocial && cfg.ruc ? ` · ${cfg.razonSocial} · RUC ${cfg.ruc}` : ''}
        </p>
        <p className="presu__fino">
          Esta cotización es una propuesta de precio, no una boleta ni una factura: el pedido
          queda en firme cuando recibimos el adelanto, y hasta entonces puedes cambiar lo que
          quieras. Precio válido hasta la fecha indicada arriba. Cada pieza se pinta a mano: los
          colores y acabados pueden variar ligeramente respecto a las referencias.
        </p>
      </footer>

      {/* Aceptar va antes de las acciones del papel: es lo que se espera
          que haga despues de leer el precio. Una rechazada no lo enseña. */}
      {p.estado !== 'rechazada' && (
        <AceptarCotizacion
          token={clave}
          whatsapp={cfg.whatsapp}
          titulo={p.titulo ?? 'tu pieza'}
          yaAceptada={p.estado === 'aceptada'}
        />
      )}

      <BotonImprimir whatsapp={cfg.whatsapp} titulo={p.titulo ?? 'tu pieza'} />
    </main>
  )
}
