import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { getConfiguracion, getPagina, getSlugsPaginas } from '@/lib/datos'
import { SALUDO_GENERAL, waLink } from '@/lib/whatsapp'
import { Cabecera, CierreWhatsapp } from '@/components/Secciones'
import { Plegables } from '@/components/Plegables'

type Props = { params: Promise<{ pagina: string }> }

export async function generateStaticParams() {
  const slugs = await getSlugsPaginas()
  // "nosotros" tiene su propia ruta; aqui solo van las de /legal.
  return slugs.filter((s) => s !== 'nosotros').map((pagina) => ({ pagina }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { pagina } = await params
  const p = await getPagina(pagina)
  return p
    ? { title: p.titulo, description: p.resumen ?? undefined }
    : { title: 'Página no encontrada' }
}

export default async function Legal({ params }: Props) {
  const { pagina } = await params
  if (pagina === 'nosotros') notFound()
  const [p, config] = await Promise.all([getPagina(pagina), getConfiguracion()])
  if (!p) notFound()

  return (
    <>
      <section className="seccion">
        <div className="contenedor">
          <Cabecera titulo={p.titulo} ojo={p.ojo ?? ''} />
          <div className="prosa">
            {p.resumen && <p style={{ fontSize: 'var(--paso-1)' }}>{p.resumen}</p>}
            {/* Con cuatro apartados o mas se pliega; con menos se lee de corrido. */}
            <Plegables cuerpo={p.cuerpo} />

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
