'use client'

import { useActionState } from 'react'
import { buscarPedido, type Resultado } from '@/app/(frontend)/seguimiento/acciones'
import { conGuion, LARGO_CODIGO, normalizarCodigo } from '@/lib/codigo'
import { Icono } from './Iconos'

/**
 * Un campo y un botón: el cliente escribe su código y entra a ver su pieza.
 *
 * El campo se va formateando mientras escribe (7F3K-2QXR) y arregla por el
 * camino las confusiones de siempre: la O por el 0, la I y la L por el 1.
 * Así el que lee su código de una pantalla de teléfono y teclea una O
 * entra igual, en vez de recibir un "no encontrado" que no explica nada.
 *
 * `useActionState` y no un estado a mano porque el envío lo hace una acción
 * de servidor: ahí vive el límite por IP, y el navegador no decide nada.
 */
export function BuscadorPedido() {
  const [resultado, enviar, enviando] = useActionState<Resultado, FormData>(buscarPedido, null)

  return (
    <form className="buscap" action={enviar}>
      <div className="buscap__fila">
        <label className="buscap__campo">
          <span className="buscap__etq">Código de seguimiento</span>
          <input
            name="codigo"
            // Dos grupos de cuatro, más el guion.
            maxLength={LARGO_CODIGO + 1}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            inputMode="text"
            placeholder="7F3K-2QXR"
            aria-describedby="buscap-ayuda"
            required
            onChange={(e) => {
              e.target.value = conGuion(normalizarCodigo(e.target.value).slice(0, LARGO_CODIGO))
            }}
          />
        </label>
        <button className="btn btn--cat" type="submit" disabled={enviando}>
          {enviando ? 'Buscando…' : 'Ver mi pedido'}
          {!enviando && <Icono nombre="flecha" grosor={1.8} />}
        </button>
      </div>

      <p className="buscap__ayuda" id="buscap-ayuda">
        Son {LARGO_CODIGO} caracteres. Te lo mandamos por WhatsApp junto con tu cotización y
        cuando confirmamos tu pedido.
      </p>

      {resultado?.error && (
        <p className="buscap__error" role="alert">
          <Icono nombre="ojo" grosor={1.8} />
          {resultado.error}
        </p>
      )}
    </form>
  )
}
