import { readFile } from 'fs/promises'
import path from 'path'

/**
 * La marca de Monkeds en el panel, en lugar del logotipo de Payload.
 *
 * Los dos SVG se leen del disco y se incrustan en linea en vez de usar
 * <img src="...">: el logotipo esta hecho con `fill: currentColor`, y
 * dentro de una etiqueta <img> el navegador lo pinta negro sobre el fondo
 * oscuro del panel, o sea invisible. Incrustado hereda el color del texto
 * y funciona igual en el tema claro y en el oscuro.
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
  if (!svg) return <strong style={{ fontSize: 28 }}>Monkeds</strong>

  return (
    <div
      aria-label="Monkeds"
      style={{ width: 'min(280px, 70vw)', color: 'var(--theme-elevation-1000)' }}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  )
}

/** El chico, el de la esquina de la barra de navegacion. */
export async function IconoMonkeds() {
  const svg = await leerSvg('src', 'app', '(frontend)', 'icon.svg')
  if (!svg) return <strong>M</strong>

  return (
    <div
      aria-label="Monkeds"
      style={{ width: 26, height: 26, borderRadius: 5, overflow: 'hidden', display: 'flex' }}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  )
}
