'use client'

/**
 * Abre el diálogo de impresión del navegador, donde "Guardar como PDF" es
 * una de las opciones. No se genera el PDF en el servidor a propósito: eso
 * pide un navegador sin ventana corriendo en la máquina, que en 2 GB de RAM
 * compartidos con cuatro aplicaciones no cabe. El PDF que sale de aquí es
 * exactamente el mismo archivo.
 *
 * El propio botón lleva `no-imprimir`, así que no sale en el papel.
 */
export function BotonImprimir() {
  return (
    <div className="no-imprimir presu__acciones">
      <button className="btn btn--cat" type="button" onClick={() => window.print()}>
        Descargar en PDF
      </button>
      <p className="presu__fino">
        En el diálogo que se abre, elige <b>Guardar como PDF</b> en el destino.
      </p>
    </div>
  )
}
