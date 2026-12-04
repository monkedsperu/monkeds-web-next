import { readFile } from 'fs/promises'
import path from 'path'

/**
 * La marca de Monkeds en el panel, en lugar de la de Payload.
 *
 * Los SVG se leen del disco y se incrustan en linea en vez de usar
 * <img src="...">: el logotipo esta hecho con `fill: currentColor`, y
 * dentro de una etiqueta <img> el navegador lo pinta negro sobre el fondo
 * oscuro del panel, o sea invisible. Incrustado hereda el color del texto
 * y funciona igual en el tema claro y en el oscuro.
 *
 * El isotipo es distinto: lleva sus colores fijos (#111 y rojo), asi que
 * va sobre un cuadro amarillo, igual que el icono de la pestaña.
 *
 * Las clases mk-logo y mk-iso existen porque el <svg> incrustado hay que
 * dimensionarlo a el, no a su contenedor: sin width y height propios, un
 * SVG se pinta a su tamaño por defecto y se sale de la caja. Un estilo en
 * linea no puede apuntar a un hijo, asi que van en custom.scss.
 */

async function leerSvg(...partes: string[]) {
  try {
    const svg = await readFile(path.join(process.cwd(), ...partes), 'utf8')
    // Fuera el prologo XML: dentro de un documento HTML no pinta nada.
    return svg.replace(/<\?xml[\s\S]*?\?>/, '').replace(/<!--[\s\S]*?-->/g, '')
  } catch {
    return ''
  }
}

/** El grande, el de la pantalla de inicio de sesion. */
export async function LogoMonkeds() {
  const svg = await leerSvg('public', 'logo.svg')
  if (!svg) return <strong style={{ fontSize: 28, letterSpacing: '.04em' }}>MONKEDS</strong>

  return (
    <div
      aria-label="Monkeds"
      className="mk-logo"
      style={{ width: 'min(280px, 70vw)', color: 'var(--theme-elevation-1000)' }}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  )
}

/** El chico, el de la esquina de la barra de navegacion. */
export async function IconoMonkeds() {
  const svg = await leerSvg('public', 'isotipo.svg')
  if (!svg) return <strong>M</strong>

  return (
    <span
      aria-label="Monkeds"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: 28,
        height: 28,
        borderRadius: 6,
        background: '#ffcd11',
        padding: 4,
        boxSizing: 'border-box',
      }}
    >
      <span className="mk-iso" dangerouslySetInnerHTML={{ __html: svg }} />
    </span>
  )
}
