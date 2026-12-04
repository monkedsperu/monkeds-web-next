'use client'

import { useEffect, useRef } from 'react'
import { useAllFormFields, useForm } from '@payloadcms/ui'

/**
 * Copia el presupuesto en cuanto lo eliges, no al guardar.
 *
 * El servidor ya lo copiaba, pero solo al guardar: elegias el
 * presupuesto, veias el formulario vacio y parecia que no habia pasado
 * nada. Rellenar algo para que al guardar te lo pisen es peor que
 * rellenarlo dos veces.
 *
 * Esto es solo para el ojo. Quien manda sigue siendo el hook del
 * servidor, que vuelve a copiar al guardar: si este componente no se
 * ejecutara, la cotizacion saldria igual de bien.
 *
 * No pisa nada escrito: solo rellena lo que este vacio.
 */

/** Del presupuesto a la cotizacion, con el mismo nombre o con otro. */
const CAMPOS: [desde: string, hasta: string][] = [
  ['titulo', 'titulo'],
  ['cliente', 'cliente'],
  ['clienteWhatsapp', 'clienteWhatsapp'],
  ['descripcion', 'descripcion'],
  ['imagen', 'imagen'],
  ['escala', 'escala'],
  ['alturaCm', 'alturaCm'],
  ['personajes', 'personajes'],
  ['cantidad', 'cantidad'],
  ['base', 'base'],
  ['acabado', 'acabado'],
  ['piezasIntercambiables', 'piezasIntercambiables'],
  ['semanas', 'semanas'],
  ['envio', 'envio'],
  ['precioFinal', 'precioBase'],
]

const vacio = (v: unknown) => v === undefined || v === null || v === '' || v === 0

export function CopiarDelPresupuesto() {
  const [campos, dispatchFields] = useAllFormFields()
  const { setModified } = useForm()
  const id = campos?.presupuesto?.value as number | string | undefined
  // Para no volver a copiar el mismo presupuesto en cada repintado.
  const copiado = useRef<number | string | undefined>(undefined)

  useEffect(() => {
    if (!id || copiado.current === id) return
    copiado.current = id

    let vigente = true
    fetch(`/api/presupuestos/${id}?depth=0`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((p: Record<string, unknown> | null) => {
        if (!vigente || !p) return
        let toco = false
        for (const [desde, hasta] of CAMPOS) {
          const valor = p[desde]
          if (vacio(valor)) continue
          if (!vacio(campos?.[hasta]?.value)) continue
          dispatchFields({ type: 'UPDATE', path: hasta, value: valor })
          toco = true
        }
        // Marcar el formulario como tocado: si no, Payload cree que no
        // hay nada que guardar y el boton se queda dormido.
        if (toco) setModified(true)
      })
      .catch(() => {})
    return () => {
      vigente = false
    }
    // `campos` cambia en cada tecla; depender de el repetiria la copia.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, dispatchFields, setModified])

  return null
}
