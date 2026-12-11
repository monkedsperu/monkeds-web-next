import Link from 'next/link'
import type { Metadata } from 'next'
import { getConfiguracion, getModelos } from '@/lib/datos'
import { descuento, imagen, soles } from '@/lib/formato'
import { SALUDO_GENERAL, waLink } from '@/lib/whatsapp'
import { Cabecera, CierreWhatsapp } from '@/components/Secciones'
import { Icono } from '@/components/Iconos'

export const metadata: Metadata = {
  title: 'Modelos 3D',
  description:
    'Archivos STL listos para imprimir, hechos por Monkeds. Te los enviamos por WhatsApp y los guardamos por si los pierdes.',
}

export default async function Modelos() {
  const [config, modelos] = await Promise.all([getConfiguracion(), getModelos()])

  return (
    <>
      <section className="seccion">
        <div className="contenedor">
          <Cabecera titulo="Modelos 3D" ojo="Archivos STL para imprimir tú mismo" />

          <p className="prosa" style={{ fontSize: 'var(--paso-1)', maxWidth: '58ch' }}>
            Si tienes tu propia impresora, puedes llevarte el archivo. Lo compras una vez y te lo
            mandamos por WhatsApp. Guardamos una copia de tu lado: si lo pierdes, nos escribes y te
            lo reenviamos.
          </p>

          {/* Antes de que vea un solo precio: esto no son figuras. */}
          <div className="digital" style={{ maxWidth: '58ch' }}>
            <p className="digital__t">
              <Icono nombre="cubo" grosor={2} />
              Aquí se venden archivos, no figuras
            </p>
            <p>
              Lo que compras es el STL para imprimirlo tú mismo: no se envía nada físico y
              necesitas tu propia impresora 3D. Si lo que quieres es la figura ya hecha y pintada,
              está en <Link href="/catalogo">el catálogo</Link>.
            </p>
            <p>
              Salvo que diga lo contrario, la licencia es de <b>uso personal</b>: imprime las que
              quieras para ti, pero no para venderlas. Para imprimir y vender, escríbenos: hay una
              licencia comercial con otro precio.
            </p>
          </div>

          {modelos.length === 0 ? (
            <div className="vacio">
              <Icono nombre="cubo" grosor={1.4} />
              <p>
                Todavía no hay modelos publicados. Si buscas un archivo en concreto, escríbenos y
                te decimos si lo tenemos.
              </p>
            </div>
          ) : (
            <div className="rejilla" style={{ marginTop: '2.5rem' }}>
              {modelos.map((m) => {
                const foto = imagen(m.portada, 'card', true)
                return (
                  <Link className="pieza" key={m.id} href={`/modelo/${m.slug}`}>
                    <span className="t-tilt-card modelo__foto">
                      {foto && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={foto.src}
                          alt={foto.alt || m.titulo}
                          width={foto.width}
                          height={foto.height}
                          loading="lazy"
                        />
                      )}
                      <span className="pieza__sellos">
                        <span className="sello sello--negro">
                          <Icono nombre="cubo" grosor={1.8} />
                          STL
                        </span>
                        {descuento(m) > 0 && (
                          <span className="sello oferta">−{descuento(m)}%</span>
                        )}
                      </span>
                    </span>
                    <span className="pieza__cuerpo">
                      <span className="pieza__titulo">{m.titulo}</span>
                      <span className="pieza__meta">
                        {m.licencia === 'comercial' ? 'Licencia comercial' : 'Uso personal'}
                        {/* El numero solo si se sabe: sin lineas en la lista
                            esto decia "0 archivos". */}
                        {m.archivos?.length
                          ? ` · ${m.archivos.length} ${m.archivos.length === 1 ? 'archivo' : 'archivos'}`
                          : ''}
                      </span>
                      <span className="pieza__fila">
                        <span className="pieza__precio">
                          {soles(m.precio)}
                          {m.precioAntes ? (
                            <small className="precio-antes">{soles(m.precioAntes)}</small>
                          ) : null}
                        </span>
                      </span>
                    </span>
                  </Link>
                )
              })}
            </div>
          )}
        </div>
      </section>

      <CierreWhatsapp href={waLink(config.whatsapp, SALUDO_GENERAL)} />
    </>
  )
}
