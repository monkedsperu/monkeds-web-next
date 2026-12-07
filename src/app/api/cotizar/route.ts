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
  /*
   * Lo que el cliente marco en la calculadora, validado contra las
   * mismas listas que tiene la coleccion. Un valor inventado se cae
   * solo, y lo que falte simplemente no se guarda.
   */
  const eleccionLimpia = (v: unknown) => {
    const e = (v ?? {}) as Record<string, unknown>
    const entero = (x: unknown, tope: number) => {
      const n = Math.round(Number(x))
      return Number.isFinite(n) && n >= 0 && n <= tope ? n : undefined
    }
    const deLista = (x: unknown, lista: string[]) =>
      typeof x === 'string' && lista.includes(x) ? x : undefined

    // El tipo generado los quiere con su union exacta; aqui ya estan
    // validados contra esa misma lista, asi que el cast es honesto.
    return {
      personajes: entero(e.personajes, 20),
      alturaCm: entero(e.alturaCm, 300),
      piezasIntercambiables: entero(e.piezasIntercambiables, 20),
      base: deLista(e.base, ['peana', 'tematica', 'escenario', 'diorama']),
      acabado: deLista(e.acabado, ['basico', 'medio', 'premium']),
      envio: deLista(e.envio, ['lima', 'provincia', 'recojo']),
      escala: deLista(e.escala, ['1/4', '1/6', '1/8', '1/10']),
      /*
       * El servicio que eligio en la calculadora manda sobre el del
       * formulario: es la decision que tomo mirando precios. "Completo"
       * se llama "figura" en la coleccion, que es como se llamaba antes
       * de que la calculadora preguntara nada.
       */
      servicio: ((v) => (v === 'completo' ? 'figura' : v))(
        deLista(e.servicio, ['completo', 'impresion', 'pintado']),
      ),
    } as {
      personajes?: number
      alturaCm?: number
      piezasIntercambiables?: number
      base?: 'peana' | 'tematica' | 'escenario' | 'diorama'
      acabado?: 'basico' | 'medio' | 'premium'
      envio?: 'lima' | 'provincia' | 'recojo'
      escala?: '1/4' | '1/6' | '1/8' | '1/10'
      servicio?: 'figura' | 'impresion' | 'pintado'
    }
  }

  /*
   * Quita las claves vacias antes de esparcirlas.
   *
   * Esparcir { servicio: undefined } no deja el valor anterior: lo pisa
   * con undefined. Sin esto, una peticion que no venga de la calculadora
   * borraria el servicio que mando el formulario, y es obligatorio.
   */
  const soloLoQueHay = <T extends Record<string, unknown>>(o: T) =>
    Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Partial<T>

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
      // Por si la calculadora no mando nada; abajo lo pisa si lo hizo.
      servicio,
      contactoNombre: nombre,
      contactoWhatsapp: whatsapp,
      contactoEmail: email || undefined,
      mensaje: mensaje || undefined,
      // El rango que la calculadora le enseño. Se limpia igual que todo lo
      // que llega de fuera: un numero, positivo y dentro de lo creible.
      estimadoDesde: soles(cuerpo.estimadoDesde),
      estimadoHasta: soles(cuerpo.estimadoHasta),
      // Lo que marco en la calculadora. Cada valor se limpia contra su
      // lista: lo que mande el navegador no entra tal cual a la base.
      ...soloLoQueHay(eleccionLimpia(cuerpo.eleccion)),
      /* La campaña o el dominio desde el que salto, recortado y sin
         caracteres de control: es texto de fuera, aunque sea corto. */
      origen:
        typeof cuerpo.origen === 'string'
          ? cuerpo.origen.replace(/[^\x20-\x7e\u00a0-\uffff]/g, '').trim().slice(0, 200) || undefined
          : undefined,
      notasInternas: `Enviado desde la web. IP ${ip}.`,
    },
  })

  return NextResponse.json({ ok: true })
}
