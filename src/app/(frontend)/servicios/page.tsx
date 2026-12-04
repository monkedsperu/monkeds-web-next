import Link from 'next/link'
import type { Metadata } from 'next'
import { getConfiguracion, getPrecios } from '@/lib/datos'
import { soles } from '@/lib/formato'
import { mensajeServicio, SALUDO_GENERAL, waLink } from '@/lib/whatsapp'
import { Cabecera, CierreWhatsapp, Proceso, Servicios } from '@/components/Secciones'
import { enlaceOculto } from '@/lib/menu'
import { Icono } from '@/components/Iconos'

export const metadata: Metadata = {
  title: 'Servicios',
  description:
    'Figuras de colección, impresión 3D en resina, pintado profesional y modelado 3D. Precios de referencia.',
}

export default async function PaginaServicios() {
  const [config, precios] = await Promise.all([getConfiguracion(), getPrecios()])
  const wa = (servicio: string) => waLink(config.whatsapp, mensajeServicio(servicio))

  return (
    <>
      <section className="seccion">
        <div className="contenedor">
          <Cabecera titulo="Qué hacemos" ojo="Cuatro servicios y las clases" />
          <Servicios precios={precios} destino={() => '/cotizar'} />
        </div>
      </section>

      <section className="seccion" style={{ background: 'var(--fondo-alt)' }}>
        <div className="contenedor">
          <Cabecera titulo="Figura completa por escala" ojo="Precios de referencia" />
          <div className="escalas">
            {(precios.escalas ?? []).map((e) => (
              <div className="escala" key={e.escala}>
                <span className="escala__e">{e.escala}</span>
                <span className="escala__cm">~{e.alturaAprox} cm</span>
                <span className="escala__p">
                  <small>desde </small>
                  {soles(e.precioBase)}
                </span>
              </div>
            ))}
          </div>

          <div style={{ marginTop: '2.5rem' }}>
            <Cabecera titulo="Pintado por tamaño" ojo="Si ya tienes la pieza impresa" />
            <div className="escalas">
              {(precios.pintado ?? []).map((t) => (
                <div className="escala" key={t.nombre}>
                  <span className="escala__e" style={{ fontSize: 'var(--paso-0)' }}>{t.nombre}</span>
                  <span className="escala__p">
                    <small>desde </small>
                    {soles(t.precio)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <p className="modal__nota" style={{ marginTop: '1.5rem', maxWidth: '62ch' }}>
            {precios.nota}
          </p>

          <div className="hero__acciones" style={{ marginTop: '2rem' }}>
            {!enlaceOculto(config, '/cotizar') && (
              <Link className="btn btn--cat" href="/cotizar">
                Arma tu pedido y mira el precio
              </Link>
            )}
            <a className="btn btn--linea" href={wa('impresión 3D')} target="_blank" rel="noopener noreferrer">
              Cotizar una impresión
            </a>
          </div>
        </div>
      </section>

      <section className="seccion" id="clases">
        <div className="contenedor">
          <Cabecera titulo="Clases y mentoría" ojo="Próximamente, online" />
          <div className="servicios">
            <article className="servicio">
              <span className="ico">
                <Icono nombre="pincel" />
              </span>
              <span className="servicio__t">Pintado de figuras, paso a paso</span>
              <span className="servicio__d">
                Preparación de la pieza, imprimado, aerografía, pincel seco, sombras y acabados.
                Online y adaptado a tu nivel. Estamos armando los grupos.
              </span>
              <span className="servicio__p">
                <a href={wa('las clases de pintado')} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'underline' }}>
                  Avísame cuando abran
                </a>
              </span>
            </article>
          </div>
        </div>
      </section>

      <section className="seccion" style={{ background: 'var(--fondo-alt)' }}>
        <div className="contenedor">
          <Cabecera titulo="Cómo se pide" ojo="Sin sorpresas" />
          <Proceso />
        </div>
      </section>

      <CierreWhatsapp href={waLink(config.whatsapp, SALUDO_GENERAL)} />
    </>
  )
}
