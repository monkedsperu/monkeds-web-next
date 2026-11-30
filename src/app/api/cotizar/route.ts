import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

/**
 * Única puerta de escritura pública del sitio.
 *
 * Las colecciones tienen `create` cerrado, así que la API REST de Payload no
 * acepta altas anónimas: todo lo que entra pasa por aquí y por tres filtros.
 * Eso es lo que evita el problema que tuvo la web anterior, con cientos de
 * registros de bots en formularios sin validación.
 */

const LIMITE_POR_HORA = 5
const golpes = new Map<string, number[]>()
// ponytail: contador en memoria, suficiente para un proceso. Si algún día la web
// corre en varias instancias, esto pasa a Redis o a una tabla con TTL.

function pasaLimite(ip: string) {
  const ahora = Date.now()
  const hace1h = ahora - 60 * 60 * 1000
  const previos = (golpes.get(ip) ?? []).filter((t) => t > hace1h)
  if (previos.length >= LIMITE_POR_HORA) return false
  previos.push(ahora)
  golpes.set(ip, previos)
  if (golpes.size > 5000) golpes.clear() // techo de memoria, barrido simple
  return true
}

async function turnstileValido(token: string | undefined, ip: string) {
  const secreto = process.env.TURNSTILE_SECRET_KEY
  if (!secreto) return true // sin clave configurada, el captcha no bloquea
  if (!token) return false
  try {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ secret: secreto, response: token, remoteip: ip }),
    })
    const data = (await r.json()) as { success?: boolean }
    return data.success === true
  } catch {
    return false
  }
}

const SERVICIOS = ['figura', 'impresion', 'pintado', 'modelado', 'clase', 'catalogo'] as const

export async function POST(req: Request) {
  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'desconocida'

  let cuerpo: Record<string, unknown>
  try {
    cuerpo = await req.json()
  } catch {
    return NextResponse.json({ ok: false, error: 'Petición inválida.' }, { status: 400 })
  }

  // 1. Honeypot: un campo que solo un bot rellena. Respondemos ok para no enseñarle nada.
  if (typeof cuerpo.web === 'string' && cuerpo.web.length > 0) {
    return NextResponse.json({ ok: true })
  }

  // 2. Límite por IP.
  if (!pasaLimite(ip)) {
    return NextResponse.json(
      { ok: false, error: 'Demasiados envíos seguidos. Escríbenos por WhatsApp.' },
      { status: 429 },
    )
  }

  // 3. Turnstile.
  if (!(await turnstileValido(cuerpo.captcha as string | undefined, ip))) {
    return NextResponse.json({ ok: false, error: 'No pudimos verificar que seas una persona.' }, { status: 403 })
  }

  const nombre = String(cuerpo.nombre ?? '').trim()
  const whatsapp = String(cuerpo.whatsapp ?? '').replace(/\D/g, '')
  const email = String(cuerpo.email ?? '').trim()
  const mensaje = String(cuerpo.mensaje ?? '').trim()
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

  const payload = await getPayload({ config })
  await payload.create({
    collection: 'cotizaciones',
    overrideAccess: true, // la colección está cerrada; esta ruta es la que valida
    data: {
      estado: 'nueva',
      servicio,
      contactoNombre: nombre,
      contactoWhatsapp: whatsapp,
      contactoEmail: email || undefined,
      mensaje: mensaje || undefined,
      notasInternas: `Enviado desde la web. IP ${ip}.`,
    },
  })

  return NextResponse.json({ ok: true })
}
