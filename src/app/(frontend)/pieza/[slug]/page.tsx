import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { RichText } from '@payloadcms/richtext-lexical/react'
import { getConfiguracion, getEsperando, getPieza, getPiezas, getSlugsPiezas } from '@/lib/datos'
import { SITIO } from '@/lib/sitio'
import { descuento, disponibilidad, galeriaDe, imagen, plazoDe, soles } from '@/lib/formato'
import { mensajePieza, waLink } from '@/lib/whatsapp'
import { GaleriaPieza } from '@/components/GaleriaPieza'
import { PiezaCard } from '@/components/PiezaCard'
import { Cabecera, CierreWhatsapp } from '@/components/Secciones'
import { Icono } from '@/components/Iconos'
import { PiezaJson } from '@/components/Estructurado'
import { Avisame } from '@/components/Avisame'

type Props = { params: Promise<{ slug: string }> }

/* Las fichas salen del build. Lo que las actualiza es el hook de la
   coleccion Piezas, que invalida esta ruta al guardar. */
export async function generateStaticParams() {
  return (await getSlugsPiezas()).map((slug) => ({ slug }))
}


export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const p = await getPieza(slug)
  if (!p) return { title: 'Pieza no encontrada' }
  const foto = imagen(p.portada, 'full', true)
  return {
    title: p.metaTitulo || `${p.titulo}${p.obra ? ` · ${p.obra}` : ''}`,
    description:
      p.metaDescripcion ||
      `${p.titulo} en resina, pintada a mano${p.escala && p.escala !== 'otra' ? `, escala ${p.escala}` : ''}.`,
    openGraph: foto ? { images: [{ url: foto.src, width: foto.width, height: foto.height }] } : undefined,
  }
}

export default async function FichaPieza({ params }: Props) {
  const { slug } = await params
  const [pieza, config] = await Promise.all([getPieza(slug), getConfiguracion()])
  if (!pieza) notFound()

  const fotos = galeriaDe(pieza)
  const estado = disponibilidad(pieza)
  const dto = descuento(pieza)
  const wa = waLink(config.whatsapp, mensajePieza(pieza, SITIO))

  const relacionadas = (await getPiezas({ limite: 5 })).docs.filter((p) => p.id !== pieza.id).slice(0, 4)

  /* La lista de espera se ofrece cuando la pieza no se puede llevar hoy:
     a cotizar, por encargo, o en stock pero sin unidades. Para lo que esta
     en la estanteria no tiene sentido apuntarse a nada. */
  const hayQueEsperar = pieza.modoVenta !== 'stock' || (pieza.stock ?? 0) <= 0
  const esperando = hayQueEsperar ? await getEsperando(pieza.id) : 0

  const incluye = [
    'Pieza montada y sellada con barniz mate',
    'Base acabada a juego',
    pieza.tipo === 'diorama' ? 'Escenario completo con ambientación' : 'Caja con protección para el envío',
    'Fotos de cada etapa durante la producción',
  ]

  return (
    <>
      <PiezaJson pieza={pieza} config={config} base={SITIO} />
      <section className="seccion" style={{ paddingBottom: '2rem' }}>
        <div className="contenedor">
          <nav className="miga">
            <Link href="/catalogo">Catálogo</Link> <span>/</span> <span>{pieza.titulo}</span>
          </nav>

          <div className="ficha">
            <GaleriaPieza fotos={fotos} titulo={pieza.titulo} />

            <div className="ficha__cuerpo">
              <div className="ficha__sellos">
                <span className={`sello ${estado.clase}`}>{estado.texto}</span>
                {dto > 0 && <span className="sello oferta">−{dto}%</span>}
                {pieza.yaVendida && <span className="sello sello--negro">Portafolio</span>}
              </div>

              <h1 className="ficha__titulo">{pieza.titulo}</h1>
              {pieza.obra && <p className="modal__nota">{pieza.obra}</p>}

              {pieza.descripcion && (
                <div className="modal__desc">
                  <RichText data={pieza.descripcion} />
                </div>
              )}

              <div className="modal__specs">
                <div>
                  <div className="spec__k">Escala</div>
                  <div className="spec__v">{pieza.escala && pieza.escala !== 'otra' ? pieza.escala : '—'}</div>
                </div>
                <div>
                  <div className="spec__k">Altura</div>
                  <div className="spec__v">{pieza.alturaCm ? `${pieza.alturaCm} cm` : '—'}</div>
                </div>
                <div>
                  <div className="spec__k">Tipo</div>
                  <div className="spec__v" style={{ textTransform: 'capitalize' }}>{pieza.tipo}</div>
                </div>
                <div>
                  <div className="spec__k">Entrega</div>
                  <div className="spec__v">
                    {pieza.modoVenta === 'stock' ? 'Inmediata' : plazoDe(pieza).largo}
                  </div>
                </div>
              </div>

              <div className="modal__incluye">
                <ul>
                  {incluye.map((x) => (
                    <li key={x}>
                      <Icono nombre="check" grosor={2.4} />
                      {x}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="modal__precio">
                {pieza.precioAntes ? <small className="precio-antes">{soles(pieza.precioAntes)}</small> : null}
                {pieza.precio ? (
                  <>
                    {pieza.modoVenta !== 'stock' && 'Desde '}
                    {soles(pieza.precio)}
                  </>
                ) : (
                  'Precio a consultar'
                )}
              </div>

              <a className="btn btn--wa modal__wa" href={wa} target="_blank" rel="noopener noreferrer">
                <Icono nombre="whatsapp" grosor={1.8} />
                Pedir por WhatsApp
              </a>
              <p className="modal__nota">
                Adelanto 50% para empezar, o 30% en piezas sobre S/ 1000. Yape o transferencia.
                Emitimos boleta y factura.
              </p>

              {hayQueEsperar && <Avisame pieza={pieza.id} esperando={esperando} />}
            </div>
          </div>
        </div>
      </section>

      {relacionadas.length > 0 && (
        <section className="seccion" style={{ background: 'var(--fondo-alt)' }}>
          <div className="contenedor">
            <Cabecera titulo="También hicimos" ojo="Del taller" />
            <div className="rejilla">
              {relacionadas.map((p) => (
                <PiezaCard key={p.id} pieza={p} />
              ))}
            </div>
          </div>
        </section>
      )}

      <CierreWhatsapp href={wa} />
    </>
  )
}
