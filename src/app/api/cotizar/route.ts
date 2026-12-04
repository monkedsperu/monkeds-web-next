import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { esTrampa, ipDe, pasaCaptcha, pasaLimite } from '@/lib/puerta'

/**
 * Única puerta de escritura pública del sitio.
 *
 * Las colecciones tienen `create` cerrado, así que la API REST de Payload no
 * acepta altas anónimas: todo lo que entra pasa por aquí y por tres filtros.
 * Eso es lo que evita el problema que tuvo la web anterior, con cientos de
 * registros de bots en formularios sin validación.
 */

const SERVICIOS = ['figura', 'impresion', 'pintado', 'modelado', 'clase', 'catalogo'] as const

export async function POST(req: Request) {
  const ip = ipDe(req)
  const payload = await getPayload({ config })

  let cuerpo: Record<string, unknown>
  try {
    cuerpo = await req.json()
  } catch {
    return NextResponse.json({ ok: false, error: 'Petición inválida.' }, { status: 400 })
  }

  // 1. Honeypot: un campo que solo un bot rellena. Respondemos ok para no enseñarle nada.
  if (esTrampa(cuerpo)) {
    return NextResponse.json({ ok: true })
  }

  // 2. Límite por IP.
  if (!(await pasaLimite(payload, 'cotizar', ip))) {
    return NextResponse.json(
      { ok: false, error: 'Demasiados envíos seguidos. Escríbenos por WhatsApp.' },
      { status: 429 },
    )
  }

  // 3. Turnstile.
  if (!(await pasaCaptcha(cuerpo.captcha, ip))) {
    return NextResponse.json({ ok: false, error: 'No pudimos verificar que seas una persona.' }, { status: 403 })
  }

  const nombre = String(cuerpo.nombre ?? '').trim()
  const whatsapp = String(cuerpo.whatsapp ?? '').replace(/\D/g, '')
  const email = String(cuerpo.email ?? '').trim()
  const mensaje = String(cuerpo.mensaje ?? '').trim()
  /* Lo que manda el navegador no se guarda tal cual: un numero, y dentro
     de un rango creible. Un millon de soles en este campo no rompe nada,
     pero ensucia la comparacion con el presupuesto, que es para lo unico
     que sirve. */
  const soles = (v: unknown) => {
    const n = Number(v)
    return Number.isFinite(n) && n > 0 && n < 100000 ? Math.round(n * 100) / 100 : undefined
  }
  const servicio = SERVICIOS.includes(cuerpo.servicio as (typeof SERVICIOS)[number])
    ? (cuerpo.servicio as (typeof SERVICIOS)[number])
    : 'figura'

  if (nombre.length < 2 || nombre.length > 80) {
    return NextResponse.json({ ok: false, error: 'Escribe tu nombre.' }, { status: 400 })
  }
  if (whatsapp.length < 9 || whatsapp.length > 15) {
    return NextResponse.json({ ok: false, error: 'Revisa tu número de WhatsApp.' }, { status: 400 })
  }
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return NextResponse.json({ ok: false, error: 'Ese correo no parece válido.' }, { status: 400 })
  }
  if (mensaje.length > 2000) {
    return NextResponse.json({ ok: false, error: 'El mensaje es demasiado largo.' }, { status: 400 })
  }

  await payload.create({
    collection: 'solicitudes',
    overrideAccess: true, // la colección está cerrada; esta ruta es la que valida
    data: {
      estado: 'nueva',
      servicio,
      contactoNombre: nombre,
      contactoWhatsapp: whatsapp,
      contactoEmail: email || undefined,
      mensaje: mensaje || undefined,
      // El rango que la calculadora le enseño. Se limpia igual que todo lo
      // que llega de fuera: un numero, positivo y dentro de lo creible.
      estimadoDesde: soles(cuerpo.estimadoDesde),
      estimadoHasta: soles(cuerpo.estimadoHasta),
      notasInternas: `Enviado desde la web. IP ${ip}.`,
    },
  })

  return NextResponse.json({ ok: true })
}
