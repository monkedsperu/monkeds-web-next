/**
 * Revisa el esquema de Payload antes de que lo haga Postgres.
 *
 * Nació de un fallo real: un reemplazo de tildes convirtió
 * `defaultValue: 'impresion'` en `'impresión'`. El valor dejó de existir en el
 * enum, pero nada se quejó hasta que la base intentó el ALTER TABLE y la web
 * reventó en tiempo de ejecución. Aquí se cae antes, y dice dónde.
 *
 *   node tests/esquema.check.mjs
 */
import assert from 'assert'
import { register } from 'tsx/esm/api'

register()
const { default: config } = await import('../src/payload.config.ts')
const resuelto = await (typeof config?.then === 'function' ? config : Promise.resolve(config))

const problemas = []

/** Los identificadores viajan a la base: tienen que ser ASCII. */
const esAscii = (s) => typeof s === 'string' && !/[^\x20-\x7E]/.test(s)

function revisarCampos(campos, donde) {
  for (const campo of campos ?? []) {
    const ruta = campo.name ? `${donde}.${campo.name}` : donde

    if (campo.name && !esAscii(campo.name)) {
      problemas.push(`${ruta}: el nombre del campo lleva acentos; se usa como columna en la base`)
    }

    if (campo.type === 'select' && Array.isArray(campo.options)) {
      const valores = campo.options.map((o) => (typeof o === 'string' ? o : o.value))

      for (const v of valores) {
        if (!esAscii(v)) problemas.push(`${ruta}: la opción "${v}" lleva acentos; es un valor de enum`)
      }

      const def = campo.defaultValue
      if (def !== undefined && def !== null && typeof def !== 'function') {
        for (const d of Array.isArray(def) ? def : [def]) {
          if (!valores.includes(d)) {
            problemas.push(
              `${ruta}: defaultValue "${d}" no está entre sus opciones (${valores.join(', ')})`,
            )
          }
        }
      }
    }

    // Payload anida campos dentro de pestañas, filas, grupos, arrays y bloques.
    if (Array.isArray(campo.fields)) revisarCampos(campo.fields, ruta)
    if (Array.isArray(campo.tabs)) {
      for (const t of campo.tabs) revisarCampos(t.fields, t.name ? `${donde}.${t.name}` : donde)
    }
    if (Array.isArray(campo.blocks)) {
      for (const b of campo.blocks) revisarCampos(b.fields, `${ruta}.${b.slug}`)
    }
  }
}

for (const c of resuelto.collections ?? []) {
  if (!esAscii(c.slug)) problemas.push(`colección "${c.slug}": el slug lleva acentos`)
  revisarCampos(c.fields, c.slug)
}
for (const g of resuelto.globals ?? []) {
  if (!esAscii(g.slug)) problemas.push(`global "${g.slug}": el slug lleva acentos`)
  revisarCampos(g.fields, g.slug)
}

assert.deepStrictEqual(problemas, [], '\n  ' + problemas.join('\n  '))
console.log(
  `OK — esquema sano: ${resuelto.collections.length} colecciones y ${resuelto.globals.length} globales`,
)
