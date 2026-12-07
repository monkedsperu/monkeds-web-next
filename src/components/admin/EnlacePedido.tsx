'use client'

import { useEffect, useState } from 'react'
import { useFormFields } from '@payloadcms/ui'
import { waLink } from '@/lib/whatsapp'
import { conGuion } from '@/lib/codigo'
import { BloqueEnlace, SinEnlace } from './BloqueEnlace'

const ETIQUETA = 'Enlace de seguimiento'

/**
 * Los dos enlaces que se le mandan al cliente de un pedido: el seguimiento
 * y, si el pedido salió de una cotización, también la cotización.
 *
 * El botón de WhatsApp abre el chat del cliente con el mensaje y el enlace
 * ya escritos. El número ya está en el pedido: buscarlo otra vez en la
 * agenda era el paso donde esto dejaba de hacerse.
 */
export function EnlacePedido() {
  const campos = useFormFields(([fields]) => ({
    token: fields?.token?.value as string | undefined,
    id: fields?.id?.value as number | string | undefined,
    nombre: fields?.clienteNombre?.value as string | undefined,
    whatsapp: fields?.clienteWhatsapp?.value as string | undefined,
    cotizacion: fields?.cotizacion?.value as number | string | undefined,
  }))

  const tokenCotizacion = useTokenCotizacion(campos.cotizacion)

  if (!campos.token) {
    return <SinEnlace etiqueta={ETIQUETA} texto="Se genera al guardar por primera vez." />
  }

  const origen = window.location.origin
  const url = `${origen}/seguimiento/${campos.token}`
  const codigo = campos.id ? `MK-${String(campos.id).padStart(4, '0')}` : 'tu pedido'
  const saludo = campos.nombre ? `Hola ${campos.nombre}` : 'Hola'
  const mensaje =
    `${saludo}, aquí puedes seguir tu pedido ${codigo} y ver las fotos ` +
    `del taller conforme avanzamos:\n${url}\n\n` +
    /* El codigo suelto debajo del enlace: el dia que el enlace se
       pierda entre doscientos mensajes, con esto entra solo. */
    `Si lo pierdes, entra a ${origen}/seguimiento y escribe tu codigo: ${conGuion(campos.token)}`

  return (
    <>
      <BloqueEnlace
        etiqueta={ETIQUETA}
        url={url}
        codigo={campos.token}
        nota="Cualquiera con el enlace o el codigo puede verlo. No lleva tus notas internas."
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

      {tokenCotizacion && (
        <BloqueEnlace
          etiqueta="Cotización de este pedido"
          url={`${origen}/cotizacion/${tokenCotizacion}`}
          codigo={tokenCotizacion}
          nota="La cotización que aceptó. Útil si pregunta qué incluía el precio."
        />
      )}
    </>
  )
}

/**
 * El token de la cotización asociada.
 *
 * El formulario solo guarda el id de la relación, así que hay que pedirlo.
 * Si falla no se enseña nada: es un extra, y un error aquí no puede dejar
 * sin enlace de seguimiento al pedido.
 */
function useTokenCotizacion(id: number | string | undefined) {
  // Se guarda junto al id que se pidio. Asi, al cambiar la relacion, el
  // token viejo deja de valer en el mismo render en que cambia el id, sin
  // tener que vaciarlo desde el efecto.
  const [traido, setTraido] = useState<{ para: number | string; token: string | null }>()

  useEffect(() => {
    if (!id) return
    let vigente = true
    fetch(`/api/cotizaciones/${id}?depth=0`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => vigente && setTraido({ para: id, token: d?.token ?? null }))
      .catch(() => vigente && setTraido({ para: id, token: null }))
    return () => {
      vigente = false
    }
  }, [id])

  return id && traido?.para === id ? traido.token : null
}
