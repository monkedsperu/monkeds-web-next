import type { Configuracion, Pieza } from '@/payload-types'
import { imagen } from '@/lib/formato'

/**
 * Los datos estructurados de schema.org.
 *
 * Sin esto Google ve una página con un número suelto y no sabe que es un
 * precio. Con esto puede mostrar el precio y la disponibilidad al costado
 * del resultado, que para una tienda es la diferencia entre aparecer y
 * aparecer con la ficha puesta.
 *
 * Solo se declara lo que es cierto. Nada de valoraciones ni de reseñas
 * inventadas: Google las penaliza y, además, serían mentira.
 */

function Json({ datos }: { datos: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      // Contenido propio, salido de la base. El escape evita que un título
      // con "</script>" dentro corte la etiqueta.
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(datos).replace(/</g, '\\u003c'),
      }}
    />
  )
}

const limpiarUrl = (base: string) => base.replace(/\/$/, '')

/** El taller: quién es, dónde está y por dónde se le escribe. */
export function NegocioJson({ config, base }: { config: Configuracion; base: string }) {
  const sitio = limpiarUrl(base)
  const logo = imagen(config.logo, 'full')
  const redes = [config.instagram, config.facebook, config.tiktok, config.cults3d].filter(Boolean)

  return (
    <Json
      datos={{
        '@context': 'https://schema.org',
        '@type': 'LocalBusiness',
        '@id': `${sitio}/#taller`,
        name: config.marca,
        legalName: config.razonSocial ?? undefined,
        taxID: config.ruc ?? undefined,
        description: config.descripcionCorta ?? undefined,
        url: sitio,
        image: logo ? `${sitio}${logo.src}` : undefined,
        telephone: config.whatsapp ? `+${config.whatsapp}` : undefined,
        email: config.email ?? undefined,
        priceRange: 'S/ 60 – S/ 2000',
        address: {
          '@type': 'PostalAddress',
          streetAddress: config.direccionFiscal ?? undefined,
          addressLocality: 'Breña',
          addressRegion: 'Lima',
          addressCountry: 'PE',
        },
        sameAs: redes.length > 0 ? redes : undefined,
      }}
    />
  )
}

/** Una pieza del catálogo, con su precio y su disponibilidad. */
export function PiezaJson({
  pieza,
  config,
  base,
}: {
  pieza: Pieza
  config: Configuracion
  base: string
}) {
  const sitio = limpiarUrl(base)
  const fotos = [imagen(pieza.portada, 'full'), ...(pieza.galeria ?? []).map((g) => imagen(g.imagen, 'full'))]
    .flatMap((f) => (f ? [`${sitio}${f.src}`] : []))
    .slice(0, 6)

  // Una pieza por encargo se puede volver a pedir siempre; la de stock se
  // agota. "Vendida" no es lo mismo que "descontinuada": queda en portafolio.
  const stock =
    pieza.modoVenta === 'stock'
      ? (pieza.stock ?? 0) > 0
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock'
      : 'https://schema.org/PreOrder'

  return (
    <Json
      datos={{
        '@context': 'https://schema.org',
        '@type': 'Product',
        '@id': `${sitio}/pieza/${pieza.slug}#producto`,
        name: pieza.titulo,
        description: pieza.metaDescripcion ?? config.descripcionCorta ?? undefined,
        image: fotos.length > 0 ? fotos : undefined,
        sku: pieza.slug ?? undefined,
        category: pieza.tipo ?? undefined,
        material: 'Resina',
        brand: { '@type': 'Brand', name: config.marca },
        manufacturer: { '@id': `${sitio}/#taller` },
        height: pieza.alturaCm
          ? { '@type': 'QuantitativeValue', value: pieza.alturaCm, unitCode: 'CMT' }
          : undefined,
        offers: pieza.precio
          ? {
              '@type': 'Offer',
              url: `${sitio}/pieza/${pieza.slug}`,
              price: pieza.precio,
              priceCurrency: 'PEN',
              availability: stock,
              itemCondition: 'https://schema.org/NewCondition',
              seller: { '@id': `${sitio}/#taller` },
            }
          : undefined,
      }}
    />
  )
}
