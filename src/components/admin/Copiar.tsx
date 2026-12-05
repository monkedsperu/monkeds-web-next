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

/** Para comparar sin pelearse con numeros contra textos ni con objetos. */
const mismo = (a: unknown, b: unknown) => {
  const limpio = (v: unknown) =>
    v && typeof v === 'object' ? String((v as { id?: unknown }).id ?? '') : String(v ?? '')
  return limpio(a) === limpio(b)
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
   * URL. Si venimos de ahi, hay que enlazar la relacion antes de nada.
   */
  const deLaUrl = params?.get('campo') === origen ? params.get('de') : null
  const yaEnlazado = estado?.[origen]?.value as number | string | undefined
  /*
   * Payload registra los campos despues del primer pintado. Despachar
   * sobre un campo que todavia no existe en el estado no hace nada, y
   * eso era lo que pasaba: los datos se copiaban pero el desplegable se
   * quedaba vacio. Hay que esperar a que exista.
   */
  const registrado = Boolean(estado && origen in estado)

  useEffect(() => {
    if (!deLaUrl || !registrado || yaEnlazado) return
    dispatchFields({ type: 'UPDATE', path: origen, value: Number(deLaUrl) || deLaUrl })
    setModified(true)
  }, [deLaUrl, registrado, yaEnlazado, origen, dispatchFields, setModified])

  const id = yaEnlazado ?? deLaUrl ?? undefined
  const copiado = useRef<number | string | undefined>(undefined)
  /** Lo que se heredo y con que valor, para saber luego si sigue igual. */
  const heredado = useRef(new Map<string, unknown>())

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
          heredado.current.set(hasta, valor)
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
  }, [id, dispatchFields, setModified, ruta])

  /*
   * El resaltado se decide comparando, no escuchando.
   *
   * Antes marcaba la caja y la desmarcaba un listener de `input`. React
   * vuelve a pintar el campo al menor cambio y se llevaba por delante la
   * clase, el listener, o los dos: el color aparecia y se iba en un
   * parpadeo. Ahora, en cada repintado, se mira si el valor sigue siendo
   * el que vino heredado: si lo es, pintado; si lo cambiaste, apagado.
   */
  useEffect(() => {
    if (typeof document === 'undefined') return
    for (const [campo, valor] of heredado.current) {
      const nodo = document.getElementById(`field-${campo}`)
      const caja = nodo?.closest('.field-type') ?? nodo?.parentElement
      caja?.classList.toggle('mk-heredado', mismo(estado?.[campo]?.value, valor))
    }
  }, [estado])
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
