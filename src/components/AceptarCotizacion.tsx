'use client'

import { useActionState } from 'react'
import { aceptarCotizacion, type Aceptacion } from '@/app/(frontend)/cotizacion/acciones'
import { waLink } from '@/lib/whatsapp'
import { Icono } from './Iconos'

/**
 * El botón con el que el cliente cierra el trato desde la cotización.
 *
 * No cobra nada ni promete nada: marca la cotización como aceptada y le
 * dice que escriba por WhatsApp para el adelanto, que es como se paga
 * aquí. El valor está en que el taller se entera sin preguntar.
 *
 * Lleva `no-imprimir`: en el papel no pinta nada.
 */
export function AceptarCotizacion({
  token,
  whatsapp,
  titulo,
  yaAceptada,
}: {
  token: string
  whatsapp: string
  titulo: string
  yaAceptada: boolean
}) {
  const [estado, enviar] = useActionState<Aceptacion, FormData>(aceptarCotizacion, null)
  const listo = yaAceptada || (estado !== null && 'ok' in estado)

  const wa = waLink(
    whatsapp,
    `Hola Monkeds, acepto la cotización de "${titulo}". ¿Cómo hago el adelanto?`,
  )

  if (listo) {
    return (
      <div className="no-imprimir acepta acepta--listo">
        <p className="acepta__hecho">
          <Icono nombre="check" grosor={2} />
          <b>Cotización aceptada.</b> Ya nos llegó el aviso.
        </p>
        <p className="acepta__sig">
          El último paso es el adelanto. Escríbenos y te pasamos los datos de pago; en cuanto
          entre, empezamos y te mandamos tu código de seguimiento.
        </p>
        <a className="btn btn--cat" href={wa} target="_blank" rel="noopener noreferrer">
          <Icono nombre="whatsapp" grosor={1.8} />
          Coordinar el adelanto
        </a>
      </div>
    )
  }

  return (
    <form className="no-imprimir acepta" action={enviar}>
      <input type="hidden" name="token" value={token} />
      <p className="acepta__texto">
        Si estás de acuerdo con el precio y el plazo, acéptala aquí y coordinamos el adelanto.
        Aceptar no cobra nada.
      </p>
      <button className="btn btn--cat" type="submit">
        <Icono nombre="check" grosor={2} />
        Acepto esta cotización
      </button>
      {estado !== null && 'error' in estado && (
        <p className="acepta__error" role="alert">
          {estado.error}
        </p>
      )}
    </form>
  )
}
