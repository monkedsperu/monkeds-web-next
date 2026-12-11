/**
 * De donde llego el visitante, guardado hasta que rellena el formulario.
 *
 * El problema: la campaña viene en la URL (utm_source) y la pagina anterior
 * en document.referrer, y las dos cosas solo existen en la pagina a la que
 * cayo. Quien entra por un enlace a una pieza y despues navega a /cotizar
 * llega al formulario sin URL con parametros y con un referrer que es
 * nuestro propio dominio, asi que se guardaba como "Directo o WhatsApp".
 *
 * Eso no es un detalle: hacia que la fila mas gorda del embudo fuera la de
 * los que no se sabe de donde vienen, y que los enlaces de campaña solo
 * contaran si el visitante aterrizaba justo en /cotizar y enviaba sin
 * moverse de ahi. Casi nadie hace eso.
 *
 * La solucion es la mas corta que funciona: en la primera pagina de la
 * visita se anota el origen en sessionStorage, y el formulario lo lee de
 * ahi. Dura lo que dura la pestaña, que es exactamente lo que hace falta.
 *
 * Gana el primer toque, no el ultimo: quien llego por Instagram y luego dio
 * una vuelta por el catalogo sigue siendo de Instagram. Lo que se quiere
 * saber es que lo trajo, no por donde paso.
 *
 * No se guarda nada de la persona: la campaña o el dominio del que salto.
 */

export const CLAVE_ORIGEN = 'monkeds-origen'

/** Lo que se mira, en orden. La campaña manda sobre el dominio. */
const UTM = ['utm_source', 'utm_medium', 'utm_campaign']

/** Mas que esto no es un origen, es alguien jugando con la URL. */
const LARGO_MAX = 200

/**
 * El script que anota el origen, para el <head> del sitio.
 *
 * Va como script en linea y no como componente de React a proposito: tiene
 * que correr en la primera pagina de la visita, que es la unica que conoce
 * el referrer y los parametros. Un componente cliente tambien lo haria,
 * pero costaria un bulto de JavaScript y una hidratacion para ocho lineas
 * que no pintan nada.
 *
 * Las navegaciones siguientes son del lado del cliente y no vuelven a
 * ejecutarlo, que es justo lo que se quiere: ya esta anotado.
 */
export const GUARDAR_ORIGEN = `
try {
  if (!sessionStorage.getItem('${CLAVE_ORIGEN}')) {
    var u = new URL(location.href);
    var o = ${JSON.stringify(UTM)}
      .map(function (k) { return u.searchParams.get(k); })
      .filter(Boolean)
      .join(' / ');
    if (!o && document.referrer) {
      var h = new URL(document.referrer).hostname;
      if (h !== location.hostname) o = h;
    }
    if (o) sessionStorage.setItem('${CLAVE_ORIGEN}', o.slice(0, ${LARGO_MAX}));
  }
} catch (e) {}
`

/**
 * De donde viene quien esta enviando el formulario.
 *
 * Mira primero la URL de ahora: si trae campaña, es la buena, porque el
 * visitante esta en la pagina a la que lo mando el enlace. Despues lo
 * anotado al llegar. El referrer de ahora va al final porque en una
 * navegacion interna es nuestro propio dominio, que no dice nada.
 *
 * Solo lo sabe el navegador: cuando este envio llega al servidor, el
 * referer ya es nuestra propia pagina.
 */
export function deDondeViene(): string | undefined {
  try {
    const url = new URL(window.location.href)
    const utm = UTM.map((k) => url.searchParams.get(k))
      .filter(Boolean)
      .join(' / ')
    if (utm) return utm.slice(0, LARGO_MAX)

    const guardado = sessionStorage.getItem(CLAVE_ORIGEN)
    if (guardado) return guardado.slice(0, LARGO_MAX)

    const previa = document.referrer
    if (!previa) return undefined
    const host = new URL(previa).hostname
    // Saltar entre paginas del propio sitio no es un origen.
    return host === window.location.hostname ? undefined : host
  } catch {
    return undefined
  }
}
