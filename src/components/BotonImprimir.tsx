'use client'

import { waLink } from '@/lib/whatsapp'

/**
 * Las dos acciones del cliente al final del presupuesto: llevárselo en PDF
 * o preguntar.
 *
 * El PDF sale del diálogo de impresión del navegador. No se genera en el
 * servidor a propósito: eso pide un navegador sin ventana corriendo en la
 * máquina, y en 2 GB compartidos con cuatro aplicaciones no cabe. El
 * archivo que sale es exactamente el mismo.
 *
 * Todo esto lleva `no-imprimir`, así que no aparece en el papel.
 */
export function BotonImprimir({ whatsapp, titulo }: { whatsapp: string; titulo: string }) {
  return (
    <div className="no-imprimir presu__acciones">
      <button className="btn btn--cat" type="button" onClick={() => window.print()}>
        Descargar en PDF
      </button>
      <a
        className="btn btn--linea"
        href={waLink(whatsapp, `Hola Monkeds, vi el presupuesto de "${titulo}" y quiero consultar:`)}
        target="_blank"
        rel="noopener noreferrer"
      >
        Tengo una pregunta
      </a>
      <p className="presu__fino">
        En el diálogo que se abre, elige <b>Guardar como PDF</b> en el destino.
      </p>
    </div>
  )
}
