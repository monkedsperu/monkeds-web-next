import type { Payload } from 'payload'

// Sin `import 'server-only'` a proposito, aunque esto sea codigo de
// servidor: lo importa una coleccion, y las colecciones las carga tambien
// el CLI de Payload (`payload migrate`) con tsx, fuera de Next. Ahi
// 'server-only' no resuelve y revienta la migracion.

/**
 * El correo que nos avisa de una cotizacion nueva.
 *
 * Se llama sin esperar el resultado (`void`) y se traga sus propios errores
 * a proposito: el cliente ya pulso enviar y su cotizacion ya esta guardada.
 * Si el servidor de correo tarda o falla, lo que no puede pasar es que el
 * formulario le devuelva un error y el cliente crea que no llego.
 */

const DESTINO = process.env.NOTIFICAR_A
const SITIO = process.env.NEXT_PUBLIC_SITE_URL || ''

/** Para no inyectar HTML con lo que escribio un desconocido. */
function limpio(v: unknown) {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

type Cotizacion = {
  id: number | string
  servicio?: string | null
  contactoNombre?: string | null
  contactoWhatsapp?: string | null
  contactoEmail?: string | null
  mensaje?: string | null
}

export async function avisarCotizacion(payload: Payload, doc: Cotizacion) {
  if (!DESTINO || !process.env.SMTP_HOST) return

  const nombre = limpio(doc.contactoNombre)
  const whatsapp = String(doc.contactoWhatsapp ?? '').replace(/\D/g, '')
  const enlace = `${SITIO}/admin/collections/cotizaciones/${doc.id}`

  const filas = [
    ['Nombre', nombre],
    ['WhatsApp', whatsapp ? `<a href="https://wa.me/51${whatsapp}">+51 ${whatsapp}</a>` : '-'],
    ['Email', doc.contactoEmail ? limpio(doc.contactoEmail) : '-'],
    ['Servicio', limpio(doc.servicio)],
  ]
    .map(
      ([k, v]) =>
        `<tr><td style="padding:4px 12px 4px 0;color:#6b7280">${k}</td><td style="padding:4px 0"><b>${v}</b></td></tr>`,
    )
    .join('')

  try {
    await payload.sendEmail({
      to: DESTINO,
      subject: `Cotizacion nueva de ${nombre || 'alguien'}`,
      html: `
        <div style="font-family:system-ui,sans-serif;font-size:15px;color:#111">
          <h2 style="margin:0 0 16px">Cotizacion nueva</h2>
          <table style="border-collapse:collapse;margin-bottom:16px">${filas}</table>
          ${doc.mensaje ? `<p style="white-space:pre-wrap;background:#f3f4f6;padding:12px;border-radius:6px">${limpio(doc.mensaje)}</p>` : ''}
          <p style="margin-top:20px"><a href="${enlace}">Abrir en el panel</a></p>
        </div>
      `,
    })
  } catch (err) {
    // Al registro y nada mas: la cotizacion ya esta a salvo en la base.
    payload.logger.error({ err }, 'no se pudo enviar el aviso de cotizacion')
  }
}
