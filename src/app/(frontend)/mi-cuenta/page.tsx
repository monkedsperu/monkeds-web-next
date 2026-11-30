import Link from 'next/link'
import type { Metadata } from 'next'
import { getConfiguracion } from '@/lib/datos'
import { waLink } from '@/lib/whatsapp'
import { Cabecera } from '@/components/Secciones'
import { Icono } from '@/components/Iconos'

export const metadata: Metadata = { title: 'Mi cuenta', robots: { index: false } }

export default async function MiCuenta() {
  const config = await getConfiguracion()

  return (
    <section className="seccion">
      <div className="contenedor" style={{ maxWidth: '620px' }}>
        <Cabecera titulo="Mi cuenta" ojo="Descargas y pedidos" />
        <div className="prosa">
          <p>
            La cuenta sirve para una sola cosa: si compraste un <b>modelo 3D (STL)</b>, aquí lo
            descargas las veces que quieras. Para las figuras físicas no necesitas cuenta — se
            piden por WhatsApp y el seguimiento te llega por un enlace propio.
          </p>
          <p className="nota">
            El acceso de clientes se habilita junto con la tienda de modelos digitales. Mientras
            tanto, si compraste un STL y necesitas volver a bajarlo, escríbenos y te lo reenviamos.
          </p>
        </div>

        <div className="hero__acciones" style={{ marginTop: '2rem' }}>
          <a
            className="btn btn--wa"
            href={waLink(config.whatsapp, 'Hola Monkeds, necesito ayuda con mi cuenta o mis descargas.')}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Icono nombre="whatsapp" grosor={1.8} />
            Escribir por WhatsApp
          </a>
          <Link className="btn btn--linea" href="/catalogo">Ver el catálogo</Link>
        </div>
      </div>
    </section>
  )
}
