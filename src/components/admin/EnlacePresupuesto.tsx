'use client'

import { useFormFields } from '@payloadcms/ui'
import { BloqueEnlace, SinEnlace } from './BloqueEnlace'

const ETIQUETA = 'Enlace para el cliente'

export function EnlacePresupuesto() {
  const token = useFormFields(([fields]) => fields?.token?.value as string | undefined)

  if (!token) {
    return <SinEnlace etiqueta={ETIQUETA} texto="Se genera al guardar por primera vez." />
  }

  // En el navegador siempre hay origin; el dominio sale de la propia URL
  // del panel, así que funciona igual en monkeds.com y en el nip.io.
  return (
    <BloqueEnlace
      etiqueta={ETIQUETA}
      url={`${window.location.origin}/presupuesto/${token}`}
      nota="Cualquiera con el enlace puede verlo. No lleva tus costes: solo el precio, el plazo y qué incluye."
    />
  )
}
