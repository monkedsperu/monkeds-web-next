/**
 * Los codigos que el cliente escribe a mano.
 *
 * Antes eran el token largo de 32 o 36 caracteres que sale de randomUUID.
 * Para un enlace que se pega esta bien; para un campo de busqueda en el
 * que alguien teclea lo que le mandamos por WhatsApp, no: nadie copia
 * "4bd586cf27124952afcded9c550a4b35" sin equivocarse.
 *
 * Ocho caracteres del alfabeto Crockford base32, que es el de toda la
 * vida menos la I, la L, la O y la U. Las tres primeras porque se
 * confunden con el 1 y el 0 al leerlas de una pantalla de telefono, y la
 * U porque sin ella no sale ninguna palabrota por accidente.
 *
 * Son 32^8 = 1.1 billones de combinaciones, unos 40 bits. Para adivinar
 * uno a ciegas harian falta miles de millones de intentos, y la busqueda
 * publica solo admite diez por hora y por IP (ver puerta.ts). Lo corto no
 * viene de rebajar la seguridad, viene de que el keyspace no tiene que
 * aguantar un ataque sin limite de intentos.
 */
const ALFABETO = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'

export const LARGO_CODIGO = 8

/**
 * Un codigo nuevo.
 *
 * `byte & 31` reparte los 256 valores de un byte entre las 32 letras sin
 * sesgo, porque 32 divide a 256 exacto. Con un alfabeto de otro tamano
 * haria falta descartar y repetir.
 *
 * Web Crypto y no `crypto` de Node: este modulo lo importan tambien el
 * buscador y el panel, que son codigo de navegador. Con el import de Node
 * dentro, el empaquetador tendria que resolverlo en el cliente.
 */
export function nuevoCodigo(largo = LARGO_CODIGO): string {
  const bytes = crypto.getRandomValues(new Uint8Array(largo))
  let salida = ''
  for (let i = 0; i < largo; i++) salida += ALFABETO[bytes[i]! & 31]
  return salida
}

/**
 * Lo que escribio el cliente, puesto en forma de codigo.
 *
 * Mayusculas, la I y la L valen por 1 y la O por 0 (es la regla de
 * Crockford, y es justo la equivocacion que comete quien lee un codigo de
 * una pantalla), y fuera todo lo demas: espacios, guiones, y el "MK-" que
 * alguno va a escribir delante por costumbre.
 */
export function normalizarCodigo(entrada: string): string {
  const limpio = entrada
    .toUpperCase()
    .replace(/[IL]/g, '1')
    .replace(/O/g, '0')
    .replace(new RegExp(`[^${ALFABETO}]`, 'g'), '')

  /*
   * El "MK" que alguno escribira delante por costumbre, porque es como
   * empieza el numero de pedido que ve en su cotizacion.
   *
   * Se quita solo si lo que queda mide justo un codigo, nunca a secas: la
   * M y la K estan en el alfabeto, asi que MK3K2QXR es un codigo valido y
   * recortarlo lo convertiria en otro.
   */
  return limpio.length === LARGO_CODIGO + 2 && limpio.startsWith('MK')
    ? limpio.slice(2)
    : limpio
}

/** Con guion en medio, que es como se lee y como lo mandamos: 7F3K-2QXR. */
export function conGuion(codigo: string): string {
  return codigo.length === LARGO_CODIGO
    ? `${codigo.slice(0, 4)}-${codigo.slice(4)}`
    : codigo
}

/**
 * Los tokens de antes: 32 hexadecimales, o un UUID con sus guiones.
 *
 * Siguen vivos en la base y en los enlaces que ya estan en el WhatsApp de
 * algun cliente. No se tocan: se reconocen por la forma y se buscan tal
 * cual.
 */
const ANTIGUO = /^[a-f0-9]{32}$|^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i

/**
 * El valor con el que buscar en la base, o null si lo que llego no puede
 * ser un codigo.
 *
 * Devolver null antes de consultar importa: un campo de busqueda publico
 * que lanza una consulta por cada cosa que le escriban es un grifo
 * abierto. Aqui lo que no tiene la forma de un codigo no llega a la base.
 */
export function claveDeBusqueda(entrada: string): string | null {
  const limpio = entrada.trim()
  if (!limpio) return null
  if (ANTIGUO.test(limpio)) return limpio.toLowerCase()
  const codigo = normalizarCodigo(limpio)
  return codigo.length === LARGO_CODIGO ? codigo : null
}
