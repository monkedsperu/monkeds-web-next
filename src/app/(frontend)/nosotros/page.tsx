import Link from 'next/link'
import type { Metadata } from 'next'
import { RichText } from '@payloadcms/richtext-lexical/react'
import { getConfiguracion, getDestacadas, getPagina } from '@/lib/datos'
import { imagen } from '@/lib/formato'
import { SALUDO_GENERAL, waLink } from '@/lib/whatsapp'
import { PiezaCard } from '@/components/PiezaCard'
import { Cabecera, CierreWhatsapp, Datos, Proceso } from '@/components/Secciones'
import { Icono } from '@/components/Iconos'

/**
 * Quienes somos.
 *
 * Esta pagina no vende nada, y por eso no va maquetada como una ficha de
 * producto: va maquetada como una carta. La foto a la izquierda, el texto
 * al costado centrado contra ella, y al final la firma de puno y letra.
 *
 * La firma es el punto entero de la pagina. Todo el resto del sitio habla
 * de un taller; esto es lo unico que dice que hay una persona. Por eso va
 * sola al cierre, sin nada despues que le quite el silencio.
 */

const RESPALDO = {
  titulo: 'Quiénes somos',
  ojo: 'De coleccionistas, para coleccionistas',
  resumen:
    'Monkeds es un taller peruano de figuras de colección en resina, impresas y pintadas a mano.',
}

export async function generateMetadata(): Promise<Metadata> {
  const p = await getPagina('nosotros')
  return {
    title: p?.titulo ?? RESPALDO.titulo,
    description: p?.resumen ?? RESPALDO.resumen,
  }
}

export default async function Nosotros() {
  const [config, piezas, pagina] = await Promise.all([
    getConfiguracion(),
    getDestacadas(4),
    getPagina('nosotros'),
  ])
  const taller = imagen(config.fotoTaller, 'full')

  return (
    <>
      <section className="seccion">
        <div className="contenedor">
          <Cabecera titulo={pagina?.titulo ?? RESPALDO.titulo} ojo={pagina?.ojo ?? RESPALDO.ojo} />

          <article className="carta">
            {taller ? (
              <figure className="carta__foto">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={taller.src}
                  srcSet={taller.srcSet}
                  sizes="(max-width: 900px) 92vw, 48vw"
                  alt={taller.alt || 'El taller de Monkeds'}
                  width={taller.width}
                  height={taller.height}
                />
              </figure>
            ) : (
              <div className="vacio">
                <Icono nombre="camara" grosor={1.4} />
                <p>
                  Aquí va la foto del taller. Súbela en el panel, en{' '}
                  <b>Configuración del sitio → Marca → Foto del taller</b>.
                </p>
              </div>
            )}

            <div className="carta__texto">
              <div className="prosa carta__cuerpo">
                {pagina ? (
                  <>
                    {pagina.resumen && <p className="carta__entrada">{pagina.resumen}</p>}
                    <RichText data={pagina.cuerpo} disableContainer />
                  </>
                ) : (
                  <p>
                    Falta el texto de esta página. Créala en el panel, en{' '}
                    <b>Contenido → Páginas</b>, con el slug <b>nosotros</b>.
                  </p>
                )}
              </div>

              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="carta__firma"
                src="/firma.png"
                alt="Firma de Monkar"
                width={420}
                height={404}
              />
            </div>
          </article>
        </div>
      </section>

      <section className="seccion" style={{ background: 'var(--fondo-alt)' }}>
        <div className="contenedor">
          <Cabecera titulo="Cómo se pide" ojo="Sin sorpresas" />
          <Proceso />
          <Datos />
        </div>
      </section>

      {piezas.length > 0 && (
        <section className="seccion">
          <div className="contenedor">
            <Cabecera titulo="Del taller" ojo="Algunas piezas" />
            <div className="rejilla">
              {piezas.map((p) => (
                <PiezaCard key={p.id} pieza={p} />
              ))}
            </div>
            <div className="mas">
              <Link className="btn btn--linea" href="/catalogo">
                Ver todo el catálogo
              </Link>
            </div>
          </div>
        </section>
      )}

      <CierreWhatsapp href={waLink(config.whatsapp, SALUDO_GENERAL)} />
    </>
  )
}
