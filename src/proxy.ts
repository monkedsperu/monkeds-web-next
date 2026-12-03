import { NextResponse, type NextRequest } from 'next/server'

/**
 * El panel solo contesta desde esta maquina.
 *
 * En cuanto el sitio sale por un tunel para enseñarselo a alguien, /admin
 * queda publicado en internet con el resto. La contraseña aguanta un rato;
 * los robots que barren dominios de tunel, no. Desde fuera devolvemos 404,
 * que ni siquiera admite que haya un panel detras.
 *
 * Para abrirlo a un dominio de verdad (el dia del despliegue):
 *   ADMIN_HOSTS=admin.monkeds.com,monkeds.com
 */
const LOCALES = new Set(['localhost', '127.0.0.1', '[::1]', '::1'])

const permitidos = (process.env.ADMIN_HOSTS ?? '')
  .split(',')
  .map((h) => h.trim().toLowerCase())
  .filter(Boolean)

export default function proxy(req: NextRequest) {
  // El puerto no decide nada: localhost:3000 y localhost:4000 son la misma maquina.
  const host = (req.headers.get('host') ?? '').toLowerCase().replace(/:\d+$/, '')

  if (LOCALES.has(host) || permitidos.includes(host)) return NextResponse.next()

  return new NextResponse('No encontrado', {
    status: 404,
    headers: { 'content-type': 'text/plain; charset=utf-8' },
  })
}

export const config = { matcher: ['/admin', '/admin/:path*'] }
