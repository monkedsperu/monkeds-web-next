/**
 * Marcar paginas para que Next las vuelva a generar.
 *
 * Varias rutas (/modelos, /servicios, /cotizar, /nosotros, /legal/...) no
 * dependen de la peticion, asi que Next las prerenderiza durante el build y
 * nginx las sirve con `s-maxage` de un anyo. Sin esto, publicar un modelo o
 * cambiar un precio en el panel no se ve hasta la siguiente compilacion: el
 * dato esta en la base, pero el HTML que llega al visitante es el viejo.
 *
 * El import es dinamico y va envuelto porque los scripts de `payload run` y
 * las migraciones cargan las colecciones fuera de Next, donde `next/cache`
 * no existe y no hay nada que invalidar.
 *
 * Nada de `import 'server-only'` aqui: eso rompe la CLI de Payload.
 */

export async function revalidar(...rutas: string[]) {
  try {
    const { revalidatePath } = await import('next/cache')
    for (const ruta of rutas) revalidatePath(ruta)
  } catch {
    /* fuera de Next no hay cache que invalidar */
  }
}

/**
 * Todo el sitio. Para lo que sale en la cabecera y el pie de cada pagina:
 * el telefono, las redes, el aviso. Cambiar el numero de WhatsApp en un
 * sitio tiene que cambiarlo en todos.
 */
export async function revalidarSitio() {
  try {
    const { revalidatePath } = await import('next/cache')
    revalidatePath('/', 'layout')
  } catch {
    /* fuera de Next no hay cache que invalidar */
  }
}
