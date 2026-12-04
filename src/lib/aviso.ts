import type { Aviso } from '@/payload-types'
import type { DatosAviso } from '@/components/AvisoEmergente'
import { imagen, soles } from './formato'

/**
 * ¿Toca mostrar este aviso hoy?
 *
 * Las dos fechas se comparan por día, no por hora. Un aviso que empieza el
 * 15 sale desde el primer minuto del 15, y uno que termina el 20 sigue
 * saliendo hasta la medianoche del 20: el admin eligió un día en un
 * calendario, no un instante, y esperar lo otro sería traicionarlo.
 */
export function vigente(aviso: Aviso, hoy = new Date()): boolean {
  const dia = (valor: unknown) => {
    const d = typeof valor === 'string' || valor instanceof Date ? new Date(valor) : null
    if (!d || Number.isNaN(d.getTime())) return null
    return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  }
  const hoyDia = dia(hoy)!
  const desde = dia(aviso.desde)
  const hasta = dia(aviso.hasta)
  if (desde !== null && hoyDia < desde) return false
  if (hasta !== null && hoyDia > hasta) return false
  return true
}

/**
 * Lo que el cartel le enseña al visitante, según su tipo.
 *
 * En un aviso de pieza se rellenan solos la foto, el precio y el botón a su
 * ficha. Lo que el admin escriba a mano manda siempre: así puede anunciar
 * una pieza con una foto distinta de la del catálogo.
 */
export function datosAviso(aviso: Aviso): DatosAviso {
  const pieza =
    aviso.tipo === 'pieza' && typeof aviso.pieza === 'object' && aviso.pieza ? aviso.pieza : null
  const foto = imagen(aviso.imagen, 'card') ?? (pieza ? imagen(pieza.portada, 'card', true) : null)

  return {
    /*
     * La versión decide a quién se le vuelve a mostrar. Lleva el id, así que
     * un aviso nuevo le sale a todo el mundo aunque alguien hubiera cerrado
     * el anterior; y lleva la fecha de modificación, así que corregir el
     * mensaje también cuenta como aviso nuevo. Antes esto era un campo que
     * había que acordarse de cambiar a mano.
     */
    version: `${aviso.id}-${aviso.updatedAt}`,
    titulo: aviso.titulo,
    etiqueta: aviso.etiqueta,
    mensaje: aviso.mensaje,
    donde: aviso.donde,
    retrasoSeg: aviso.retrasoSeg,
    codigo: aviso.tipo === 'pieza' ? null : aviso.codigo,
    botonTexto: aviso.botonTexto || (pieza ? 'Ver la pieza' : null),
    botonEnlace: aviso.botonEnlace || (pieza ? `/pieza/${pieza.slug}` : null),
    imagen: foto,
    precio: pieza && pieza.modoVenta !== 'cotizar' && pieza.precio ? soles(pieza.precio) : null,
  }
}
