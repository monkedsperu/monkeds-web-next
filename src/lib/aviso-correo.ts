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

const SERVICIOS: Record<string, string> = {
  figura: 'Figura de colección (proceso completo)',
  impresion: 'Solo impresión 3D',
  pintado: 'Solo pintado',
  modelado: 'Modelado 3D',
  clase: 'Clases',
  catalogo: 'Pieza del catálogo',
}

export async function avisarCotizacion(payload: Payload, doc: Cotizacion) {
  if (!DESTINO || !process.env.SMTP_HOST) return

  const nombre = limpio(doc.contactoNombre)
  const whatsapp = String(doc.contactoWhatsapp ?? '').replace(/\D/g, '')
  const enlace = `${SITIO}/admin/collections/cotizaciones/${doc.id}`
  const texto = String(doc.mensaje ?? '')

  // El resumen que arma el cotizador trae esta linea. Sacarla al asunto es
  // lo que permite saber si una cotizacion merece atencion inmediata sin
  // abrir nada.
  const estimado = texto.match(/Estimado:\s*(.+)/)?.[1]?.trim()

  const filas = [
    ['Nombre', nombre || '-'],
    [
      'WhatsApp',
      whatsapp
        ? `<a href="https://wa.me/51${whatsapp}" style="color:#111">+51 ${whatsapp}</a>`
        : '-',
    ],
    ['Email', doc.contactoEmail ? limpio(doc.contactoEmail) : '-'],
    ['Servicio', limpio(SERVICIOS[String(doc.servicio)] ?? doc.servicio)],
  ]
    .map(
      ([k, v]) =>
        `<tr><td style="padding:5px 16px 5px 0;color:#6b7280;white-space:nowrap">${k}</td><td style="padding:5px 0"><b>${v}</b></td></tr>`,
    )
    .join('')

  try {
    await payload.sendEmail({
      to: DESTINO,
      subject: estimado
        ? `Cotizacion de ${nombre || 'alguien'} — ${estimado}`
        : `Cotizacion nueva de ${nombre || 'alguien'}`,
      html: `
        <div style="font-family:system-ui,sans-serif;font-size:15px;color:#111;max-width:640px">
          <h2 style="margin:0 0 4px">Cotización nueva</h2>
          ${estimado ? `<p style="margin:0 0 16px;font-size:22px;font-weight:800">${limpio(estimado)}</p>` : ''}

          <table style="border-collapse:collapse;margin-bottom:18px">${filas}</table>

          ${
            texto
              ? `<div style="white-space:pre-wrap;background:#f3f4f6;padding:14px 16px;border-radius:8px;line-height:1.6">${limpio(texto)}</div>`
              : '<p style="color:#6b7280">No escribió nada en el mensaje.</p>'
          }

          <p style="margin:22px 0 0">
            ${
              whatsapp
                ? `<a href="https://wa.me/51${whatsapp}" style="display:inline-block;background:#ffcd11;color:#111;padding:11px 20px;border-radius:8px;text-decoration:none;font-weight:700">Responder por WhatsApp</a>&nbsp;&nbsp;`
                : ''
            }
            <a href="${enlace}" style="color:#6b7280">Abrir en el panel</a>
          </p>
        </div>
      `,
    })
  } catch (err) {
    // Al registro y nada mas: la cotizacion ya esta a salvo en la base.
    payload.logger.error({ err }, 'no se pudo enviar el aviso de cotizacion')
  }
}
