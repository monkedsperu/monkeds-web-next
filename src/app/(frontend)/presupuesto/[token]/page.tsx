import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { getPayload } from 'payload'
import config from '@payload-config'
import { getConfiguracion } from '@/lib/datos'
import { solesExacto, telefono } from '@/lib/formato'
import { BotonImprimir } from '@/components/BotonImprimir'

/**
 * El presupuesto que ve el cliente, hecho para imprimirse en PDF.
 *
 * Solo sale lo que le compete: qué es, qué incluye, cuánto cuesta, en
 * cuánto tiempo y cómo se paga. Ni gramos, ni horas, ni márgenes, ni el
 * desglose de costes. Esta página consulta la colección saltándose el
 * control de acceso porque el token hace de llave; por eso los campos se
 * eligen a mano uno por uno.
 */

export const metadata: Metadata = { robots: { index: false, follow: false } }

async function buscar(token: string) {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'presupuestos',
    where: { token: { equals: token } },
    limit: 1,
    depth: 1,
    overrideAccess: true,
  })
  return docs[0] ?? null
}

export default async function Presupuesto({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  // Un token mal formado no toca la base.
  if (!/^[a-f0-9]{32}$/.test(token)) notFound()

  const p = await buscar(token)
  if (!p) notFound()

  const payload = await getPayload({ config })
  const [costos, cfg] = await Promise.all([
    payload.findGlobal({ slug: 'costos' }),
    getConfiguracion(),
  ])

  const puntos = (p.incluye?.length ? p.incluye : costos.incluye)?.map((x) => x.punto) ?? []
  // updatedAt siempre viene: lo pone Payload en cada guardado.
  const hecho = new Date(p.updatedAt)
  const vence = new Date(hecho)
  vence.setDate(vence.getDate() + (costos.validezDias ?? 15))

  const fecha = (d: Date) =>
    d.toLocaleDateString('es-PE', { day: 'numeric', month: 'long', year: 'numeric' })

  const imagen = typeof p.imagen === 'object' && p.imagen ? p.imagen : null
  const numero = String(p.id).padStart(4, '0')

  return (
    <main className="presu">
      <header className="presu__top">
        <div>
          <div className="presu__marca">MONKEDS</div>
          <p className="presu__sub">Figuras de colección hechas a mano · Breña, Lima</p>
        </div>
        <div className="presu__meta">
          <div>
            Presupuesto <b>N.º {numero}</b>
          </div>
          <div>{fecha(hecho)}</div>
          <div className="presu__vence">Válido hasta el {fecha(vence)}</div>
        </div>
      </header>

      {p.cliente && (
        <p className="presu__para">
          Para <b>{p.cliente}</b>
        </p>
      )}

      <section className="presu__obra">
        {imagen?.url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="presu__foto" src={imagen.url} alt={imagen.alt ?? p.titulo} />
        )}
        <div>
          <h1>{p.titulo}</h1>
          {p.descripcion && <p className="presu__desc">{p.descripcion}</p>}
          {(p.cantidad ?? 1) > 1 && (
            <p className="presu__desc">
              <b>{p.cantidad} unidades.</b> Precio por unidad: {solesExacto(p.precioUnitario ?? 0)}
            </p>
          )}
        </div>
      </section>

      <section className="presu__precio">
        <div>
          <div className="presu__k">Total</div>
          <div className="presu__v">{solesExacto(p.precioFinal ?? 0)}</div>
          <div className="presu__k">IGV incluido</div>
        </div>
        <div className="presu__plazo">
          <div className="presu__k">Entrega</div>
          <div className="presu__pv">{p.semanas ?? 4} semanas</div>
          <div className="presu__k">desde el adelanto</div>
        </div>
      </section>

      {puntos.length > 0 && (
        <section>
          <h2 className="presu__h2">Qué incluye</h2>
          <ul className="presu__lista">
            {puntos.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
        </section>
      )}

      {costos.condiciones && (
        <section>
          <h2 className="presu__h2">Condiciones</h2>
          <p className="presu__cond">{costos.condiciones}</p>
        </section>
      )}

      <footer className="presu__pie">
        <p>
          <b>Monkeds</b> · WhatsApp {telefono(cfg.whatsapp)} · monkeds.com
        </p>
        <p className="presu__fino">
          Precio válido hasta la fecha indicada. Los colores y acabados pueden variar
          ligeramente respecto a las referencias: cada pieza se pinta a mano.
        </p>
      </footer>

      <BotonImprimir />
    </main>
  )
}
