import Link from 'next/link'
import { getConfiguracion, getDestacadas, getPrecios } from '@/lib/datos'
import { imagen } from '@/lib/formato'
import { SALUDO_GENERAL, waLink } from '@/lib/whatsapp'
import { PiezaCard } from '@/components/PiezaCard'
import { Cabecera, Cinta, CierreWhatsapp, Datos, Proceso, Servicios } from '@/components/Secciones'

const MARCAS_REGLA = ['45 cm', '40', '30', '20', '10', '0']

export default async function Portada() {
  const [config, precios, piezas] = await Promise.all([
    getConfiguracion(),
    getPrecios(),
    getDestacadas(8),
  ])

  const heroe = piezas[0]
  const foto = heroe ? imagen(heroe.portada, 'full') : null
  const wa = waLink(config.whatsapp, SALUDO_GENERAL)

  return (
    <>
      <section className="hero">
        <div className="contenedor hero__fila">
          <div className="hero__texto t-stagger is-shown">
            <span className="ojo">Figuras de colección · Impresión y pintado 3D · Perú</span>
            <h1>
              <span>Detalle</span>
              <span className="linea2">de museo</span>
            </h1>
            <p className="hero__sub">
              Imprimimos en <b>resina de alta definición</b> y pintamos{' '}
              <b>a mano, con aerógrafo y pincel</b>. Tú eliges el personaje y la escala; nosotros
              hacemos el resto.
            </p>
            <div className="hero__acciones">
              <Link className="btn btn--cat" href="/catalogo">
                Ver piezas
              </Link>
              <a className="btn btn--linea" href={wa} target="_blank" rel="noopener noreferrer">
                Pedir la mía
              </a>
            </div>
          </div>

          <div className="hero__pieza">
            <div className="regla" aria-hidden="true">
              {MARCAS_REGLA.map((m, i) => (
                <span key={m} className={`regla__m${i === 2 ? ' regla__m--on' : ''}`}>
                  {m}
                </span>
              ))}
            </div>
            <figure className="hero__marco" style={{ margin: 0 }}>
              {foto && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={foto.src} alt={foto.alt || heroe.titulo} width={foto.width} height={foto.height} />
              )}
              {heroe && (
                <figcaption className="hero__etiqueta">
                  <span>
                    {heroe.titulo}
                    {heroe.obra ? ` · ${heroe.obra}` : ''}
                  </span>
                  <span>
                    {heroe.escala && heroe.escala !== 'otra' ? `${heroe.escala} · ` : ''}
                    {heroe.alturaCm ? `${heroe.alturaCm} cm` : ''}
                  </span>
                </figcaption>
              )}
            </figure>
          </div>
        </div>
      </section>

      <Cinta />

      <section className="seccion">
        <div className="contenedor">
          <Cabecera titulo="Qué hacemos" ojo="Cuatro servicios" />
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
              Ver todo el catálogo
            </Link>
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
