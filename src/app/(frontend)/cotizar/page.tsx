import { readFile } from 'fs/promises'
import path from 'path'
import type { Metadata } from 'next'
import { getConfiguracion, getPrecios } from '@/lib/datos'
import { SALUDO_GENERAL, waLink } from '@/lib/whatsapp'
import { Cotizador } from '@/components/Cotizador'
import { Cabecera, CierreWhatsapp, Datos, Proceso } from '@/components/Secciones'

export const metadata: Metadata = {
  title: 'Arma tu pedido',
  description:
    'Elige personajes, escala, base y acabado y mira el precio al instante. Sin compromiso: lo confirmamos por WhatsApp.',
}

/** La silueta vive en public/silueta.svg para poder cambiarla sin tocar código. */
async function leerSilueta() {
  try {
    const svg = await readFile(path.join(process.cwd(), 'public', 'silueta.svg'), 'utf8')
    return svg.replace(/<!--[\s\S]*?-->/g, '')
  } catch {
    return '<svg viewBox="0 0 90 200"><rect x="30" y="10" width="30" height="185" rx="12" fill="currentColor"/></svg>'
  }
}

export default async function Cotizar() {
  const [config, precios, silueta] = await Promise.all([
    getConfiguracion(),
    getPrecios(),
    leerSilueta(),
  ])
  const wa = waLink(config.whatsapp, SALUDO_GENERAL)

  return (
    <>
      <section className="seccion" style={{ background: 'var(--fondo-alt)' }}>
        <div className="contenedor">
          <Cabecera titulo="Arma tu pedido" ojo="Precio al instante" />
          {/* El formulario de contacto lo pinta el Cotizador, para que
              salga con el resumen de lo que el cliente configuro. */}
          <Cotizador precios={precios} whatsapp={config.whatsapp} silueta={silueta} />
          <Datos />
        </div>
      </section>

      <section className="seccion">
        <div className="contenedor">
          <Cabecera titulo="Cómo sigue" ojo="Sin sorpresas" />
          <Proceso />
        </div>
      </section>

      <CierreWhatsapp href={wa} />
    </>
  )
}
