/**
 * Busca clases usadas en el JSX que no existan en el CSS.
 *
 * Nació porque al mover secciones de la maqueta se perdieron los bloques de
 * `.escalas` y `.nota`, y la página de servicios quedó como texto suelto sin
 * que nada fallara: el navegador ignora una clase que no existe, en silencio.
 *
 *   node tests/estilos.check.mjs
 */
import { readFileSync, readdirSync, statSync } from 'fs'
import { join } from 'path'
import assert from 'assert'

const CSS = 'src/app/(frontend)/styles.css'
const definidas = new Set(
  [...readFileSync(CSS, 'utf8').matchAll(/\.([a-zA-Z][\w-]*)/g)].map((m) => m[1]),
)

function tsx(dir, salida = []) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n)
    if (statSync(p).isDirectory()) tsx(p, salida)
    else if (n.endsWith('.tsx')) salida.push(p)
  }
  return salida
}

const faltantes = []
for (const archivo of tsx('src')) {
  // El panel de Payload trae sus propios estilos, y los componentes que le
  // metemos (src/components/admin) usan esas clases suyas: field-type,
  // btn--style-primary y compañía. Aquí solo miramos la web pública.
  const ruta = archivo.split('\\').join('/')
  if (ruta.includes('(payload)') || ruta.includes('components/admin')) continue
  const codigo = readFileSync(archivo, 'utf8')

  for (const [, comillas, plantilla] of codigo.matchAll(
    /className=(?:"([^"]*)"|\{`([^`]*)`\})/g,
  )) {
    // En una plantilla, lo de dentro de ${...} es una variable: no es una clase.
    const texto = (comillas ?? '') + ' ' + (plantilla ?? '').replace(/\$\{[^}]*\}/g, ' ')
    for (const clase of texto.split(/\s+/)) {
      if (!clase || !/^[a-zA-Z][\w-]*$/.test(clase)) continue
      if (!definidas.has(clase)) {
        faltantes.push(`${archivo.replace(/\\/g, '/')} usa .${clase}, que no está en el CSS`)
      }
    }
  }
}

assert.deepStrictEqual(faltantes, [], '\n  ' + faltantes.join('\n  '))
console.log(`OK — todas las clases del JSX existen en ${CSS}`)
