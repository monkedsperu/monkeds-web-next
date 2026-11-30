import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { getConfiguracion } from '@/lib/datos'
import { SALUDO_GENERAL, waLink } from '@/lib/whatsapp'
import { getPaginaLegal, PAGINAS } from '@/contenido/legal'
import { Cabecera, CierreWhatsapp } from '@/components/Secciones'

type Props = { params: Promise<{ pagina: string }> }

export function generateStaticParams() {
  return PAGINAS.map((p) => ({ pagina: p.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { pagina } = await params
  const p = getPaginaLegal(pagina)
  return p ? { title: p.titulo, description: p.resumen } : { title: 'Página no encontrada' }
}

export default async function Legal({ params }: Props) {
  const { pagina } = await params
  const p = getPaginaLegal(pagina)
  if (!p) notFound()
  const config = await getConfiguracion()

  return (
    <>
      <section className="seccion">
        <div className="contenedor">
          <Cabecera titulo={p.titulo} ojo={p.ojo} />
          <div className="prosa">
            {p.resumen && <p style={{ fontSize: 'var(--paso-1)' }}>{p.resumen}</p>}
            {p.bloques.map((b, i) => (
              <div key={i}>
                {b.h && <h2>{b.h}</h2>}
                {b.p && <p>{b.p}</p>}
                {b.lista && (
                  <ul>
                    {b.lista.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}

            {p.slug === 'libro-de-reclamaciones' && (
              <p>
                <b>{config.razonSocial ?? 'Smart Craft S.A.C.'}</b>
                {config.ruc ? ` · RUC ${config.ruc}` : ''}
                {config.direccionFiscal ? ` · ${config.direccionFiscal}` : ''}
                {config.email ? ` · ${config.email}` : ''}
              </p>
            )}
          </div>
        </div>
      </section>
      <CierreWhatsapp href={waLink(config.whatsapp, SALUDO_GENERAL)} />
    </>
  )
}
