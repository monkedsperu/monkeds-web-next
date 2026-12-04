import type { Aviso } from '@/payload-types'
import type { DatosAviso } from '@/components/AvisoEmergente'
import { imagen, soles } from './formato'

/**
 * Lo que el cartel emergente le enseña al visitante.
 *
 * Cuando el admin destaca una pieza, el cartel se rellena solo con su foto,
 * su precio y un botón a su ficha. Lo que escriba a mano manda: la imagen y
 * el botón del formulario pisan a los de la pieza, para poder anunciar una
 * pieza con una foto distinta de la de catálogo.
 */
export function datosAviso(aviso: Aviso): DatosAviso {
  const pieza = typeof aviso.pieza === 'object' && aviso.pieza ? aviso.pieza : null
  const foto = imagen(aviso.imagen, 'card') ?? (pieza ? imagen(pieza.portada, 'card', true) : null)

  return {
    /*
     * Cambiar de pieza destacada es un aviso nuevo, aunque el admin no toque
     * el campo de versión: si no, quien cerró el cartel anterior no volvería
     * a verlo nunca y el lanzamiento se lo perdería justo la gente que más
     * entra a la web.
     */
    version: pieza ? `${aviso.version}-${pieza.id}` : aviso.version,
    titulo: aviso.titulo,
    etiqueta: aviso.etiqueta,
    mensaje: aviso.mensaje,
    donde: aviso.donde,
    retrasoSeg: aviso.retrasoSeg,
    botonTexto: aviso.botonTexto || (pieza ? 'Ver la pieza' : null),
    botonEnlace: aviso.botonEnlace || (pieza ? `/pieza/${pieza.slug}` : null),
    imagen: foto,
    precio: pieza && pieza.modoVenta !== 'cotizar' && pieza.precio ? soles(pieza.precio) : null,
  }
}
