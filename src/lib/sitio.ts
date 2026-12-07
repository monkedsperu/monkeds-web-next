/**
 * La direccion publica del sitio.
 *
 * Antes se leia de la cabecera Host en cada peticion, para que un tunel de
 * demostracion mandara enlaces al tunel. Eso tenia un precio escondido:
 * llamar a `headers()` obliga a Next a renderizar la pagina en cada
 * visita, y se llevaba por delante el prerenderizado de la portada, la
 * ficha de pieza y la de modelo. Eran trece consultas a Postgres por
 * visita a la portada para que un enlace de WhatsApp dijera otra cosa
 * durante una demostracion.
 *
 * Ahora sale de la configuracion. Durante una demostracion por tunel los
 * enlaces de WhatsApp apuntan a monkeds.com, que es donde queremos que
 * vaya el cliente de todas formas.
 */
export const SITIO = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://monkeds.com').replace(/\/$/, '')

/** La URL absoluta de una ruta del sitio: `/pieza/jinx` -> `https://.../pieza/jinx`. */
export const urlDe = (ruta: string) => `${SITIO}${ruta.startsWith('/') ? ruta : `/${ruta}`}`
