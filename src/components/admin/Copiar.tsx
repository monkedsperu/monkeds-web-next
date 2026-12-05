'use client'

import { useEffect, useRef } from 'react'
import { useSearchParams } from 'next/navigation'
import { useAllFormFields, useForm } from '@payloadcms/ui'

/**
 * Rellena el formulario con lo que ya hay en la ficha de la que viene.
 *
 * El servidor tambien copia, pero solo al guardar: elegias el origen,
 * veias el formulario en blanco y parecia que no habia pasado nada.
 *
 * Esto es solo para el ojo; quien manda sigue siendo el hook del
 * servidor. Si esto fallara, la ficha saldria igual de bien al guardar.
 *
 * Lo que rellena queda resaltado, y deja de estarlo en cuanto lo tocas:
 * asi se ve de un vistazo que es heredado y que escribiste tu, sin
 * impedirte cambiar nada.
 */

const vacio = (v: unknown) => v === undefined || v === null || v === '' || v === 0

/** Marca el campo como heredado y lo desmarca al primer tecleo. */
function resaltar(ruta: string) {
  if (typeof document === 'undefined') return
  // Payload envuelve cada campo en un nodo con id="field-<ruta>".
  const campo = document.getElementById(`field-${ruta}`)
  const caja = campo?.closest('.field-type') ?? campo?.parentElement
  if (!caja) return

  caja.classList.add('mk-heredado')
  const limpiar = () => caja.classList.remove('mk-heredado')
  // `once` para no dejar escuchas colgando por cada copia.
  caja.addEventListener('input', limpiar, { once: true })
  caja.addEventListener('change', limpiar, { once: true })
}

/**
 * @param origen  campo con la relacion de la que se copia
 * @param ruta    coleccion en la API, para pedir la ficha
 * @param campos  de donde a donde. Mismo nombre casi siempre.
 */
export function useCopiar(
  origen: string,
  ruta: string,
  campos: [desde: string, hasta: string][],
) {
  const [estado, dispatchFields] = useAllFormFields()
  const { setModified } = useForm()
  const params = useSearchParams()
  /*
   * El boton "siguiente paso" de la ficha anterior manda el id por la
   * URL. Si venimos de ahi y el campo esta vacio, se enlaza solo: abrir
   * el formulario ya con el origen puesto es la mitad del trabajo.
   */
  const deLaUrl = params?.get('campo') === origen ? params.get('de') : null
  const id = (estado?.[origen]?.value as number | string | undefined) ?? deLaUrl ?? undefined

  useEffect(() => {
    if (!deLaUrl || estado?.[origen]?.value) return
    dispatchFields({ type: 'UPDATE', path: origen, value: Number(deLaUrl) || deLaUrl })
    setModified(true)
    // Solo al abrir, con lo que venga en la URL.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deLaUrl, origen])
  // Para no repetir la copia en cada repintado.
  const copiado = useRef<number | string | undefined>(undefined)

  useEffect(() => {
    if (!id || copiado.current === id) return
    copiado.current = id

    let vigente = true
    fetch(`/api/${ruta}/${id}?depth=0`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((doc: Record<string, unknown> | null) => {
        if (!vigente || !doc) return
        let toco = false
        for (const [desde, hasta] of campos) {
          const valor = doc[desde]
          if (vacio(valor) || !vacio(estado?.[hasta]?.value)) continue
          dispatchFields({ type: 'UPDATE', path: hasta, value: valor })
          // Tras el repintado, que es cuando el campo ya existe en el DOM.
          setTimeout(() => resaltar(hasta), 0)
          toco = true
        }
        // Sin esto Payload cree que no hay nada que guardar y el boton
        // se queda dormido.
        if (toco) setModified(true)
      })
      .catch(() => {})
    return () => {
      vigente = false
    }
    // `estado` cambia en cada tecla; depender de el repetiria la copia.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, dispatchFields, setModified, origen, ruta])
}

/** La cotizacion se llena con su presupuesto. */
export function CopiarDelPresupuesto() {
  useCopiar('presupuesto', 'presupuestos', [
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
  ])
  return null
}

/** El presupuesto se llena con lo que el cliente pidio por la web. */
export function CopiarDeLaSolicitud() {
  useCopiar('cotizacion', 'solicitudes', [
    ['contactoNombre', 'cliente'],
    ['contactoWhatsapp', 'clienteWhatsapp'],
    ['escala', 'escala'],
    ['personajes', 'personajes'],
    ['alturaCm', 'alturaCm'],
    ['piezasIntercambiables', 'piezasIntercambiables'],
    ['base', 'base'],
    ['acabado', 'acabado'],
    ['envio', 'envio'],
  ])
  return null
}

/** El pedido se llena con la cotizacion que el cliente acepto. */
export function CopiarDeLaCotizacion() {
  useCopiar('cotizacion', 'cotizaciones', [
    ['cliente', 'clienteNombre'],
    ['clienteWhatsapp', 'clienteWhatsapp'],
  ])
  return null
}
