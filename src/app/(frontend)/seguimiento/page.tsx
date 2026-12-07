import type { Metadata } from 'next'
import { getConfiguracion } from '@/lib/datos'
import { waLink } from '@/lib/whatsapp'
import { BuscadorPedido } from '@/components/BuscadorPedido'
import { Cabecera } from '@/components/Secciones'
import { Icono } from '@/components/Iconos'

/**
 * Dónde va el cliente que quiere ver cómo va su pieza.
 *
 * Hasta ahora la única forma de llegar al seguimiento era el enlace que le
 * mandamos por WhatsApp. El que lo perdía en la conversación tenía que
 * escribirnos para que se lo reenviáramos. Con esto entra solo.
 */
export const metadata: Metadata = {
  title: 'Ver mi pedido',
  description:
    'Consulta en qué anda tu figura con el código que te mandamos por WhatsApp: etapa, fotos del taller y fecha de entrega.',
}

export default async function BuscarPedido() {
  const config = await getConfiguracion()
  const wa = waLink(config.whatsapp, 'Hola Monkeds, perdí el código de seguimiento de mi pedido.')

  return (
    <section className="seccion">
      <div className="contenedor" style={{ maxWidth: '720px' }}>
        <Cabecera titulo="Ver mi pedido" ojo="Seguimiento" />
        <p className="buscap__intro">
          Escribe el código que te mandamos y verás en qué etapa anda tu pieza, las fotos que
          vamos subiendo desde el taller y para cuándo la tienes.
        </p>

        <BuscadorPedido />

        <p className="buscap__perdido">
          <Icono nombre="whatsapp" grosor={1.8} />
          <span>
            ¿No lo tienes a mano?{' '}
            <a href={wa} target="_blank" rel="noopener noreferrer">
              Escríbenos por WhatsApp
            </a>{' '}
            y te lo reenviamos.
          </span>
        </p>
      </div>
    </section>
  )
}
