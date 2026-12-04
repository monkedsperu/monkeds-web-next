'use client'

import { useFormFields } from '@payloadcms/ui'
import { waLink } from '@/lib/whatsapp'
import { BloqueEnlace, SinEnlace } from './BloqueEnlace'

const ETIQUETA = 'Enlace para el cliente'

/**
 * El enlace de la cotizacion, con el boton de mandarla por WhatsApp.
 *
 * El numero ya esta en la cotizacion: buscarlo otra vez en la agenda es
 * el paso donde esto deja de hacerse.
 */
export function EnlaceCotizacion() {
  const campos = useFormFields(([fields]) => ({
    token: fields?.token?.value as string | undefined,
    titulo: fields?.titulo?.value as string | undefined,
    whatsapp: fields?.clienteWhatsapp?.value as string | undefined,
    cliente: fields?.cliente?.value as string | undefined,
  }))

  if (!campos.token) {
    return <SinEnlace etiqueta={ETIQUETA} texto="Se genera al guardar por primera vez." />
  }

  const url = `${window.location.origin}/cotizacion/${campos.token}`
  const saludo = campos.cliente ? `Hola ${campos.cliente}` : 'Hola'
  const mensaje =
    `${saludo}, aqui tienes la cotizacion de ${campos.titulo ?? 'tu pieza'}, ` +
    `con el detalle, el plazo y como pagar:\n${url}`

  return (
    <BloqueEnlace
      etiqueta={ETIQUETA}
      url={url}
      nota="Cualquiera con el enlace puede verlo. No lleva tus costes ni tu margen: solo el precio, el plazo y que incluye."
    >
      {campos.whatsapp && (
        <a
          href={waLink(campos.whatsapp, mensaje)}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn--style-secondary btn--size-small"
          style={{ margin: 0 }}
        >
          Enviar por WhatsApp
        </a>
      )}
    </BloqueEnlace>
  )
}
