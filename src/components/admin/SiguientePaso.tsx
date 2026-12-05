'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useDocumentInfo } from '@payloadcms/ui'

/**
 * El boton que crea el paso siguiente de la venta, ya enlazado.
 *
 * Crea la ficha en el servidor y abre la que acaba de nacer, en vez de
 * abrir un formulario vacio e intentar rellenarlo desde el navegador.
 *
 * Lo segundo es lo que hacia antes y no funcionaba: Payload registra sus
 * campos despues de pintarlos y el desplegable se quedaba en blanco
 * aunque el resto se copiara. Creandola en el servidor, los hooks hacen
 * su trabajo como en cualquier otro guardado y lo que se abre ya esta
 * entero. Una pieza menos que pueda fallar.
 */
function Paso({
  a,
  campo,
  texto,
}: {
  /** Coleccion que se crea. */
  a: string
  /** Campo suyo que apunta a esta ficha. */
  campo: string
  texto: string
}) {
  const { id } = useDocumentInfo()
  const router = useRouter()
  const [yendo, setYendo] = useState(false)
  const [error, setError] = useState('')

  if (!id) {
    return (
      <div className="field-type">
        <p style={{ fontSize: 12, opacity: 0.6, margin: 0 }}>Guarda para poder continuar.</p>
      </div>
    )
  }

  async function crear() {
    setYendo(true)
    setError('')
    try {
      const r = await fetch(`/api/${a}`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ [campo]: id }),
      })
      const d = await r.json()
      if (!r.ok || !d?.doc?.id) throw new Error(d?.errors?.[0]?.message ?? 'No se pudo crear.')
      router.push(`/admin/collections/${a}/${d.doc.id}`)
    } catch (e) {
      setYendo(false)
      setError(e instanceof Error ? e.message : 'No se pudo crear.')
    }
  }

  return (
    <div className="field-type">
      <button
        type="button"
        className="btn btn--style-primary btn--size-small mk-siguiente"
        onClick={crear}
        disabled={yendo}
      >
        {yendo ? 'Creando…' : texto}
      </button>
      {error && (
        <p style={{ fontSize: 11, color: 'var(--theme-error-500)', marginTop: 6 }}>{error}</p>
      )}
    </div>
  )
}

/** De la solicitud de la web al presupuesto. */
export function PasoAPresupuesto() {
  return <Paso a="presupuestos" campo="cotizacion" texto="Presupuestar esto →" />
}

/** Del presupuesto a la cotizacion que se manda. */
export function PasoACotizacion() {
  return <Paso a="cotizaciones" campo="presupuesto" texto="Hacer la cotización →" />
}

/** De la cotizacion aceptada al pedido. */
export function PasoAPedido() {
  return <Paso a="pedidos" campo="cotizacion" texto="Abrir el pedido →" />
}
