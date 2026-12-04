import Link from 'next/link'
import { RichText } from '@payloadcms/richtext-lexical/react'
import {
  getConfiguracion,
  getConteos,
  getDestacadas,
  getPortada,
  getPrecios,
  getUrlSitio,
} from '@/lib/datos'
import { imagen } from '@/lib/formato'
import { SALUDO_GENERAL, waLink } from '@/lib/whatsapp'
import { PiezaCard } from '@/components/PiezaCard'
import { HeroPieza, type Diapositiva } from '@/components/HeroPieza'
import { Icono } from '@/components/Iconos'
import { NegocioJson } from '@/components/Estructurado'
import type { Pieza } from '@/payload-types'
import {
  Cabecera,
  Cinta,
  CierreWhatsapp,
  Datos,
  Garantias,
  Proceso,
  Servicios,
} from '@/components/Secciones'

export default async function Inicio() {
  const [config, portada, precios, piezas, conteos] = await Promise.all([
    getConfiguracion(),
    getPortada(),
    getPrecios(),
    getDestacadas(8),
    getConteos(),
  ])

  // Las que eligio el panel; si no eligio ninguna, las primeras destacadas.
  const elegidas = (portada.piezas ?? []).filter((p): p is Pieza => typeof p === 'object')
  const rotacion: Diapositiva[] = (elegidas.length > 0 ? elegidas : piezas.slice(0, 3)).flatMap(
    (p) => {
      const f = imagen(p.portada, 'full', true)
      if (!f) return []
      return [
        {
          src: f.src,
          srcSet: f.srcSet,
          alt: f.alt || p.titulo,
          ancho: f.width,
          alto: f.height,
          titulo: p.titulo,
          obra: p.obra ?? undefined,
          escala: p.escala ?? undefined,
          alturaCm: p.alturaCm ?? undefined,
        },
      ]
    },
  )

  const sitio = await getUrlSitio()
  const wa = waLink(config.whatsapp, SALUDO_GENERAL)

  return (
    <>
      <NegocioJson config={config} base={sitio} />
      <section className="hero">
        <div className="contenedor hero__fila">
          <div className="hero__texto t-stagger is-shown">
            <h1>
              <span>{portada.titulo1}</span>
              <span className="linea2">{portada.titulo2}</span>
            </h1>
            {portada.subtitulo && (
              <div className="hero__sub">
                <RichText data={portada.subtitulo} disableContainer />
              </div>
            )}
            <div className="hero__acciones">
              <Link className="btn btn--cat" href="/catalogo">
                {portada.textoCatalogo ?? 'Ver piezas'}
                <Icono nombre="flecha" grosor={1.8} />
              </Link>
              <a className="btn btn--linea" href={wa} target="_blank" rel="noopener noreferrer">
                <Icono nombre="whatsapp" grosor={1.8} />
                {portada.textoWhatsapp ?? 'Pedir la mía'}
              </a>
            </div>
            <Garantias lista={portada.garantias} />
          </div>

          <HeroPieza piezas={rotacion} segundos={portada.segundos ?? 5} />
        </div>
      </section>

      <Cinta />

      <section className="seccion">
        <div className="contenedor">
          <Cabecera titulo="Qué hacemos" ojo="Del modelo a la vitrina" />
          <Servicios precios={precios} />
        </div>
      </section>

      <section className="seccion" style={{ background: 'var(--fondo-alt)' }}>
        <div className="contenedor">
          <Cabecera titulo="El catálogo" ojo="Lo hecho se puede volver a pedir" />
          <div className="rejilla">
            {piezas.map((p) => (
              <PiezaCard key={p.id} pieza={p} />
            ))}
          </div>
          <div className="mas">
            <Link className="btn btn--linea" href="/catalogo">
              Ver las {conteos.todas} piezas
              <Icono nombre="flecha" grosor={1.8} />
            </Link>
            {conteos.oferta > 0 && (
              <Link className="mas__oferta" href="/catalogo?filtro=oferta">
                {conteos.oferta === 1
                  ? 'Hay 1 pieza en oferta'
                  : `Hay ${conteos.oferta} piezas en oferta`}
              </Link>
            )}
          </div>
        </div>
      </section>

      <section className="seccion">
        <div className="contenedor">
          <Cabecera titulo="Cómo se pide" ojo="Sin sorpresas" />
          <Proceso />
          <Datos />
        </div>
      </section>

      <CierreWhatsapp href={wa} />
    </>
  )
}
