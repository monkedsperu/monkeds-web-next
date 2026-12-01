import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { RichText } from '@payloadcms/richtext-lexical/react'
import { getConfiguracion, getModelo } from '@/lib/datos'
import { imagen, soles } from '@/lib/formato'
import { waLink } from '@/lib/whatsapp'
import { GaleriaPieza } from '@/components/GaleriaPieza'
import { CierreWhatsapp } from '@/components/Secciones'
import { Icono } from '@/components/Iconos'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const m = await getModelo(slug)
  if (!m) return { title: 'Modelo no encontrado' }
  const foto = imagen(m.portada, 'full')
  return {
    title: `${m.titulo} · STL`,
    description: `Archivo STL de ${m.titulo}, listo para imprimir en resina o filamento.`,
    openGraph: foto
      ? { images: [{ url: foto.src, width: foto.width, height: foto.height }] }
      : undefined,
  }
}

export default async function FichaModelo({ params }: Props) {
  const { slug } = await params
  const [modelo, config] = await Promise.all([getModelo(slug), getConfiguracion()])
  if (!modelo) notFound()

  const fotos = [
    imagen(modelo.portada, 'full'),
    ...(modelo.galeria ?? []).map((g) => imagen(g.imagen, 'full')),
  ]
    .filter((f): f is NonNullable<typeof f> => Boolean(f))
    .map((img) => ({ img, etiqueta: 'Render' }))

  const sitio = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://monkeds.com'
  const wa = waLink(
    config.whatsapp,
    `Hola Monkeds, quiero comprar el STL de ${modelo.titulo} — ${soles(modelo.precio)}.\n${sitio}/modelo/${modelo.slug}`,
  )

  const incluye = [
    (modelo.archivos?.length ?? 1) === 1
      ? '1 archivo STL listo para cortar'
      : `${modelo.archivos?.length} archivos STL listos para cortar`,
    modelo.licencia === 'comercial'
      ? 'Licencia comercial: puedes imprimir y vender las copias'
      : 'Licencia de uso personal: imprime las que quieras para ti',
    'Descarga permanente desde tu cuenta',
  ]

  return (
    <>
      <section className="seccion" style={{ paddingBottom: '2rem' }}>
        <div className="contenedor">
          <nav className="miga">
            <Link href="/modelos">Modelos 3D</Link> <span>/</span> <span>{modelo.titulo}</span>
          </nav>

          <div className="ficha">
            <GaleriaPieza fotos={fotos} titulo={modelo.titulo} />

            <div className="ficha__cuerpo">
              <div className="ficha__sellos">
                <span className="sello">
                  <Icono nombre="cubo" grosor={1.8} />
                  Archivo digital
                </span>
                <span className="sello">
                  {modelo.licencia === 'comercial' ? 'Licencia comercial' : 'Uso personal'}
                </span>
              </div>

              <h1 className="ficha__titulo">{modelo.titulo}</h1>

              {modelo.descripcion && (
                <div className="prosa">
                  <RichText data={modelo.descripcion} />
                </div>
              )}

              <div className="ficha__precio">
                <span className="ficha__p">{soles(modelo.precio)}</span>
                <span className="ficha__nota">pago único, descargas ilimitadas</span>
              </div>

              <ul className="incluye">
                {incluye.map((t) => (
                  <li key={t}>
                    <Icono nombre="check" grosor={2} />
                    {t}
                  </li>
                ))}
              </ul>

              {(modelo.archivos?.length ?? 0) > 0 && (
                <ul className="archivos">
                  {(modelo.archivos ?? []).map((a, i) => (
                    <li key={i}>
                      <Icono nombre="cubo" grosor={1.6} />
                      <span>{a.etiqueta || `Archivo ${i + 1}`}</span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="hero__acciones">
                <a className="btn btn--wa" href={wa} target="_blank" rel="noopener noreferrer">
                  <Icono nombre="whatsapp" grosor={1.8} />
                  Comprarlo por WhatsApp
                </a>
                <Link className="btn btn--linea" href="/mi-cuenta">
                  Ya lo compré, quiero bajarlo
                </Link>
              </div>

              <p className="nota">
                <b>Cómo funciona:</b> nos escribes, pagas por Yape o transferencia, y te creamos la
                cuenta con el modelo adentro. Desde ahí lo bajas cuando quieras, también dentro de
                dos años. Los archivos digitales no tienen devolución: pregúntanos todo lo que
                necesites antes de pagar.
              </p>
            </div>
          </div>
        </div>
      </section>

      <CierreWhatsapp href={wa} />
    </>
  )
}
