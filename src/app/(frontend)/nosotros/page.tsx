import Link from 'next/link'
import type { Metadata } from 'next'
import { getConfiguracion, getDestacadas } from '@/lib/datos'
import { imagen } from '@/lib/formato'
import { SALUDO_GENERAL, waLink } from '@/lib/whatsapp'
import { PiezaCard } from '@/components/PiezaCard'
import { Cabecera, CierreWhatsapp, Datos, Proceso } from '@/components/Secciones'
import { Icono } from '@/components/Iconos'

export const metadata: Metadata = {
  title: 'Quiénes somos',
  description: 'Monkeds es un taller peruano de figuras de colección en resina, impresas y pintadas a mano.',
}

export default async function Nosotros() {
  const [config, piezas] = await Promise.all([getConfiguracion(), getDestacadas(4)])
  const taller = imagen(config.fotoTaller, 'full')
  const tira = (config.galeriaTaller ?? []).flatMap((f) => {
    const img = imagen(f.imagen, 'card')
    return img ? [{ img, pie: f.pie }] : []
  })

  return (
    <>
      <section className="seccion">
        <div className="contenedor">
          <Cabecera titulo="Quiénes somos" ojo="El taller" />
          {taller ? (
            <figure className="taller">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={taller.src} alt={taller.alt || 'El taller de Monkeds'} width={taller.width} height={taller.height} />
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

          {tira.length > 0 && (
            <div className="tira-taller">
              {tira.map((f, i) => (
                <figure key={i}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={f.img.src}
                    alt={f.img.alt || f.pie || 'El taller de Monkeds'}
                    width={f.img.width}
                    height={f.img.height}
                    loading="lazy"
                  />
                  {f.pie && <figcaption>{f.pie}</figcaption>}
                </figure>
              ))}
            </div>
          )}
          <div className="prosa">
            <p style={{ fontSize: 'var(--paso-1)' }}>
              Monkeds es un taller peruano que hace figuras de colección por encargo. No fabricamos
              en serie: cada pieza se imprime en resina de alta definición y se pinta a mano, una
              por una, para alguien que la pidió.
            </p>
            <h2>Cómo trabajamos</h2>
            <p>
              Nos dices el personaje. Buscamos los modelos 3D disponibles, elegimos juntos la
              versión y la escala, y te pasamos un presupuesto cerrado. Recién entonces empieza la
              producción: impresión, limpieza, curado, imprimado y pintado con aerógrafo y pincel.
              Si el modelo no existe, lo esculpimos desde cero.
            </p>
            <h2>Por qué el detalle</h2>
            <p>
              El acabado es lo que separa una impresión 3D de una pieza de colección. Ahí es donde
              ponemos las horas: capas translúcidas, sombras, textura, los ojos. Es lento y no se
              puede automatizar, y por eso cada pieza tarda semanas y no días.
            </p>
            <h2>La empresa</h2>
            <p>
              {config.marca} es la marca comercial de{' '}
              <b>{config.razonSocial ?? 'Smart Craft S.A.C.'}</b>
              {config.ruc ? `, RUC ${config.ruc}` : ''}. Somos empresa formal: emitimos boleta y
              factura, y enviamos a todo el Perú.
            </p>
          </div>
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
              <Link className="btn btn--linea" href="/catalogo">Ver todo el catálogo</Link>
            </div>
          </div>
        </section>
      )}

      <CierreWhatsapp href={waLink(config.whatsapp, SALUDO_GENERAL)} />
    </>
  )
}
