'use client'

import Link from 'next/link'
import { useDocumentInfo } from '@payloadcms/ui'

/**
 * El boton que lleva al paso siguiente de la venta.
 *
 * Sin esto habia cuatro formularios y ningun camino entre ellos: acababas
 * un presupuesto y tenias que acordarte de ir al menu, entrar en
 * Cotizaciones, darle a crear y buscar en un desplegable el presupuesto
 * que acababas de cerrar. Cuatro pasos para continuar lo que ya estabas
 * haciendo.
 *
 * Pasa el id por la URL; al abrirse, el formulario nuevo se enlaza solo y
 * copia lo que le toca.
 */
function Paso({ a, de, texto }: { a: string; de: string; texto: string }) {
  const { id } = useDocumentInfo()
  if (!id) {
    return (
      <div className="field-type">
        <p style={{ fontSize: 12, opacity: 0.6, margin: 0 }}>Guarda para poder continuar.</p>
      </div>
    )
  }
  return (
    <div className="field-type">
      <Link
        className="btn btn--style-primary btn--size-small mk-siguiente"
        href={`/admin/collections/${a}/create?de=${id}&campo=${de}`}
      >
        {texto}
      </Link>
    </div>
  )
}

/** De la peticion de la web al presupuesto. */
export function PasoAPresupuesto() {
  return <Paso a="presupuestos" de="cotizacion" texto="Presupuestar esto →" />
}

/** Del presupuesto a la cotizacion que se manda. */
export function PasoACotizacion() {
  return <Paso a="cotizaciones" de="presupuesto" texto="Hacer la cotización →" />
}

/** De la cotizacion aceptada al pedido. */
export function PasoAPedido() {
  return <Paso a="pedidos" de="cotizacion" texto="Abrir el pedido →" />
}
