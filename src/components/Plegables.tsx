import { RichText } from '@payloadcms/richtext-lexical/react'
import type { Pagina } from '@/payload-types'

/**
 * Las paginas largas, partidas en desplegables.
 *
 * Las preguntas frecuentes son quince apartados seguidos, y los terminos
 * siete: de corrido son un muro de texto donde encontrar una respuesta
 * cuesta mas que preguntarla por WhatsApp. Cada "Encabezado 2" del editor
 * se vuelve la cabecera de un desplegable, y lo que viene debajo, su
 * contenido. No hay nada que configurar en el panel: se escribe la pagina
 * igual que siempre.
 *
 * Es <details> del navegador, no un acordeon de libreria: funciona sin
 * JavaScript, el teclado y los lectores de pantalla ya lo entienden, y
 * Ctrl+F lo abre solo para mostrar el resultado. La animacion va con
 * ::details-content; donde el navegador no la soporta, abre y cierra de
 * golpe, que es exactamente lo que hacia antes.
 */

type Raiz = Pagina['cuerpo']
type Nodo = Raiz['root']['children'][number]

/** El texto plano de un nodo, para la cabecera del desplegable. */
function textoDe(nodo: unknown): string {
  if (!nodo || typeof nodo !== 'object') return ''
  const n = nodo as { text?: unknown; children?: unknown[] }
  if (typeof n.text === 'string') return n.text
  return Array.isArray(n.children) ? n.children.map(textoDe).join('') : ''
}

const esApartado = (n: Nodo) => {
  const x = n as { type?: string; tag?: string }
  return x.type === 'heading' && x.tag === 'h2'
}

/** Un trozo del arbol de Lexical con la misma raiz, para pasarlo a RichText. */
const sub = (cuerpo: Raiz, nodos: Nodo[]): Raiz => ({
  ...cuerpo,
  root: { ...cuerpo.root, children: nodos },
})

export function Plegables({ cuerpo, minimo = 4 }: { cuerpo: Raiz; minimo?: number }) {
  const intro: Nodo[] = []
  const apartados: { titulo: string; nodos: Nodo[] }[] = []

  for (const nodo of cuerpo.root.children ?? []) {
    if (esApartado(nodo)) apartados.push({ titulo: textoDe(nodo), nodos: [] })
    else if (apartados.length === 0) intro.push(nodo)
    else apartados[apartados.length - 1].nodos.push(nodo)
  }

  // Dos o tres apartados se leen de corrido: plegarlos solo esconderia el
  // texto y sumaria un clic. El libro de reclamaciones cae aqui.
  if (apartados.length < minimo) return <RichText data={cuerpo} disableContainer />

  return (
    <>
      {intro.length > 0 && <RichText data={sub(cuerpo, intro)} disableContainer />}
      <div className="plegables">
        {apartados.map((a, i) => (
          // El primero abierto: se ve de entrada que esto se despliega, y la
          // pagina no arranca como una lista de titulos sin contenido.
          <details key={a.titulo || i} className="plegable" open={i === 0}>
            <summary>
              <h2 className="plegable__t">{a.titulo}</h2>
            </summary>
            <div className="plegable__cuerpo">
              <RichText data={sub(cuerpo, a.nodos)} disableContainer />
            </div>
          </details>
        ))}
      </div>
    </>
  )
}

export default Plegables
