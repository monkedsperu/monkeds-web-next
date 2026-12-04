'use client'

import { useState } from 'react'
import { useFormFields } from '@payloadcms/ui'
import { alturaRealDesdeSTL, parsearEscalas, tablaEscalas } from '@/lib/escalas'

/**
 * El calculador de escalas, dentro del panel.
 *
 * Responde a las dos preguntas de siempre en una sola tabla: cuánto mide
 * la figura en cada escala, y a qué porcentaje hay que escalar en el
 * laminador el STL que ya tienes para llegar a cada una.
 *
 * Se puede entrar por donde se tenga el dato: por lo que mide el personaje
 * de verdad, o por lo que mide el archivo que compraste. Escribir en uno
 * recalcula el otro, porque muchas veces solo se sabe uno de los dos.
 *
 * No guarda nada: lo único que se guarda del global es la lista de escalas
 * que te interesan, que son las mismas casi siempre.
 */

const num = (v: string) => Number(v.replace(',', '.'))

export function CalculadoraEscalas() {
  const escalasGuardadas = useFormFields(
    ([fields]) => fields?.escalas?.value as string | undefined,
  )
  const [alturaReal, setAlturaReal] = useState('180')
  const [origen, setOrigen] = useState('4')

  const escalas = parsearEscalas(escalasGuardadas ?? '4, 6, 7, 8, 10, 12')
  const escalaOrigen = num(origen)
  const filas = tablaEscalas(num(alturaReal), escalaOrigen, escalas)

  // Lo que mide ahora mismo el STL de partida, para poder teclear por ahí.
  const filaOrigen = filas.find((f) => f.escala === escalaOrigen)
  const alturaSTL = filaOrigen ? String(filaOrigen.alturaCm) : ''

  return (
    <div className="field-type">
      <div className="mk-esc">
        <div className="mk-esc__entradas">
          <label>
            <span>Mide el personaje de verdad</span>
            <input
              type="number"
              min="0"
              step="0.5"
              value={alturaReal}
              onChange={(e) => setAlturaReal(e.target.value)}
            />
            <small>cm. Un adulto son 170-185.</small>
          </label>

          <label>
            <span>El STL que tengo es 1:</span>
            <input
              type="number"
              min="0"
              step="0.5"
              value={origen}
              onChange={(e) => setOrigen(e.target.value)}
            />
            <small>Para sacar el porcentaje. Si no tienes ninguno, déjalo.</small>
          </label>

          <label>
            <span>…y mide</span>
            <input
              type="number"
              min="0"
              step="0.1"
              value={alturaSTL}
              onChange={(e) => setAlturaReal(String(alturaRealDesdeSTL(num(e.target.value), escalaOrigen)))}
            />
            <small>cm. Si sabes esto y no lo otro, escríbelo aquí.</small>
          </label>
        </div>

        {filas.length === 0 ? (
          <p className="mk-esc__vacio">Escribe abajo las escalas que te interesan.</p>
        ) : (
          <table className="mk-esc__tabla">
            <thead>
              <tr>
                <th>Escala</th>
                <th>Altura</th>
                <th>Escalar al</th>
                <th>Resina</th>
              </tr>
            </thead>
            <tbody>
              {filas.map((f) => (
                <tr key={f.escala} className={f.escala === escalaOrigen ? 'es-origen' : undefined}>
                  <td>1:{f.escala}</td>
                  <td>{f.alturaCm ? `${f.alturaCm} cm` : '—'}</td>
                  <td>{f.porcentaje ? `${f.porcentaje}%` : '—'}</td>
                  <td>{f.porcentaje ? `×${f.volumen}` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <p className="mk-esc__nota">
          <b>Resina</b> es cuánta gastarías respecto a la que gastas ahora. Va al cubo: bajar a
          la mitad de alto no gasta la mitad de resina, gasta la octava parte. Por eso una pieza
          chica sale mucho más barata de material de lo que parece — y una grande, mucho más cara.
        </p>
      </div>
    </div>
  )
}
