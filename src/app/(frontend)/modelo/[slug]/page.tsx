import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { RichText } from '@payloadcms/richtext-lexical/react'
import { getConfiguracion, getModelo, getSlugsModelos } from '@/lib/datos'
import { SITIO } from '@/lib/sitio'
import { descuento, imagen, soles } from '@/lib/formato'
import { waLink } from '@/lib/whatsapp'
import { GaleriaPieza } from '@/components/GaleriaPieza'
import { CierreWhatsapp } from '@/components/Secciones'
import { Icono } from '@/components/Iconos'

type Props = { params: Promise<{ slug: string }> }

/* Igual que las piezas: del build, y el hook de Modelos las invalida. */
export async function generateStaticParams() {
  return (await getSlugsModelos()).map((slug) => ({ slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const m = await getModelo(slug)
  if (!m) return { title: 'Modelo no encontrado' }
  const foto = imagen(m.portada, 'full', true)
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
    imagen(modelo.portada, 'full', true),
    ...(modelo.galeria ?? []).map((g) => imagen(g.imagen, 'full', true)),
  ]
    .filter((f): f is NonNullable<typeof f> => Boolean(f))
    .map((img) => ({ img, etiqueta: 'Render' }))

  const dto = descuento(modelo)
  const wa = waLink(
    config.whatsapp,
    `Hola Monkeds, quiero comprar el STL de ${modelo.titulo} — ${soles(modelo.precio)}${dto > 0 ? ` (−${dto}%)` : ''}.\n${SITIO}/modelo/${modelo.slug}`,
  )

  /* Sin lineas en la lista no se dice un numero. El `?? 1` de antes no
     cubria el caso: `0 ?? 1` es 0, asi que la ficha anunciaba "0 archivos
     STL listos para cortar". */
  const nArchivos = modelo.archivos?.length ?? 0
  const incluye = [
    nArchivos === 0
      ? 'Los archivos STL listos para cortar'
      : nArchivos === 1
        ? '1 archivo STL listo para cortar'
        : `${nArchivos} archivos STL listos para cortar`,
    modelo.licencia === 'comercial'
      ? 'Licencia comercial: puedes imprimir y vender las copias'
      : 'Licencia de uso personal: imprime las que quieras para ti, no para vender',
    'Te lo reenviamos siempre que lo pierdas',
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
                {dto > 0 && (
                  <>
                    <span className="precio-antes">{soles(modelo.precioAntes ?? 0)}</span>
                    <span className="sello oferta">−{dto}%</span>
                  </>
                )}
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

              {/* Lo primero que hay que entender antes de pagar: que no llega
                  una figura, y hasta donde llega la licencia. Va antes del
                  boton de comprar a proposito. */}
              <div className="digital">
                <p className="digital__t">
                  <Icono nombre="cubo" grosor={2} />
                  Esto es un archivo digital, no una figura
                </p>
                <p>
                  Recibes el STL para imprimirlo tu mismo. No se envia nada fisico: ni la pieza,
                  ni resina, ni soportes. Necesitas tu propia impresora 3D.
                </p>
                {modelo.licencia === 'comercial' ? (
                  <p>
                    <b>Licencia comercial.</b> Puedes imprimir y vender las copias que hagas. No
                    puedes revender ni compartir el archivo.
                  </p>
                ) : (
                  <p>
                    <b>Solo licencia de uso personal.</b> Imprime todas las que quieras para ti,
                    pero no para venderlas. Si quieres imprimirlas para vender, escribenos antes:
                    hay una licencia comercial con otro precio. Tampoco se puede revender ni
                    compartir el archivo.
                  </p>
                )}
              </div>

              <div className="hero__acciones">
                <a className="btn btn--wa" href={wa} target="_blank" rel="noopener noreferrer">
                  <Icono nombre="whatsapp" grosor={1.8} />
                  Comprarlo por WhatsApp
                </a>
              </div>

              <p className="nota">
                <b>Cómo funciona:</b> nos escribes, pagas por Yape o transferencia, y te mandamos el
                archivo. Lo guardamos de nuestro lado: si lo pierdes, escríbenos y te lo reenviamos,
                también dentro de 6 meses. Los archivos digitales no tienen devolución: pregúntanos
                todo lo que necesites antes de pagar.
              </p>
            </div>
          </div>
        </div>
      </section>

      <CierreWhatsapp href={wa} />
    </>
  )
}
