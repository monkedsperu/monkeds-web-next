'use client'

import { useEffect, useMemo, useState } from 'react'
import { soles } from '@/lib/formato'
import { waLink } from '@/lib/whatsapp'
import { FormularioCotizacion } from './FormularioCotizacion'
import type { Precio } from '@/payload-types'
import { ALTO_MAX, calcular, MARCAS, type EstadoCotizacion } from '@/lib/cotizacion'
import { Escena } from './Escena'

/** Las tres formas de encargar una pieza. */
const SERVICIOS = [
  { clave: 'completo' as const, nombre: 'La figura entera', detalle: 'La imprimimos y la pintamos' },
  { clave: 'impresion' as const, nombre: 'Solo impresión', detalle: 'Te la damos en crudo, la pintas tú' },
  { clave: 'pintado' as const, nombre: 'Solo pintado', detalle: 'Tú traes la figura, la pintamos' },
]

export function Cotizador({
  precios,
  whatsapp,
  silueta,
}: {
  precios: Precio
  whatsapp: string
  silueta: string
}) {
  const escalas = precios.escalas ?? []
  const idxPorDefecto = Math.max(0, escalas.findIndex((e) => e.escala === '1/6'))

  const [c, setC] = useState<EstadoCotizacion>({
    servicio: 'completo',
    personajes: 1,
    escala: idxPorDefecto,
    base: precios.bases?.[0]?.clave ?? 'peana',
    acabado: precios.acabados?.[1]?.clave ?? 'medio',
    extras: [],
    piezasExtra: 0,
    envio: precios.envios?.[0]?.clave ?? 'lima',
  })
  const [animando, setAnimando] = useState(false)

  const r = useMemo(() => calcular(precios, c), [precios, c])

  /*
   * En solo impresion no hay acabado que elegir ni extras que añadir:
   * son trabajo de pintura. Se quitan del todo, no se ocultan con el
   * atributo `hidden`, que cualquier `display` del CSS se lo salta.
   *
   * Y los numeros de los pasos se calculan, porque una lista que va
   * 1, 2, 3, 4, 6, 8 parece rota.
   */
  const pinta = c.servicio !== 'impresion'
  const n = {
    servicio: 1,
    personajes: 2,
    tamano: 3,
    base: 4,
    acabado: 5,
    piezas: pinta ? 6 : 5,
    extras: 7,
    envio: pinta ? 8 : 6,
  }
  const altoCm = r.esc?.alturaAprox ?? 30

  // Un parpadeo corto al cambiar el total, para que se note que cambió.
  useEffect(() => {
    // Encender y apagar es justamente lo que hace el parpadeo.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAnimando(true)
    const t = setTimeout(() => setAnimando(false), 150)
    return () => clearTimeout(t)
  }, [r.desde, r.hasta])

  const set = (parcial: Partial<EstadoCotizacion>) => setC((v) => ({ ...v, ...parcial }))

  const mensaje =
    'Hola Monkeds, armé esta cotización en la web:\n' +
    `• Personajes: ${c.personajes}\n` +
    `• Escala: ${r.esc?.escala} — personaje ~${altoCm} cm\n` +
    `• Base: ${r.base.nombre}${r.altoBase ? ` (+${r.altoBase} cm de alto)` : ''}\n` +
    `• Alto total: ~${r.altoTotal} cm\n` +
    `• Acabado: ${r.acabado.nombre}\n` +
    (c.piezasExtra ? `• Piezas intercambiables: ${c.piezasExtra}\n` : '') +
    (c.extras.length
      ? `• Extras: ${c.extras
          .map((k) => (precios.extras ?? []).find((e) => e.clave === k)?.nombre)
          .filter(Boolean)
          .join(', ')}\n`
      : '') +
    `• Servicio: ${SERVICIOS.find((v) => v.clave === c.servicio)?.nombre}
` +
    `• Envío: ${r.envio.nombre}${r.costoEnvio ? ` (${soles(r.costoEnvio)})` : ''}\n` +
    `• Estimado: ${soles(r.desde)} – ${soles(r.hasta)}\n\n` +
    'El personaje que quiero es:'

  return (
    <>
    <div className="cotizador">
      <div className="form">
        <div className="campo">
          <span className="campo__t">{n.servicio}. ¿Qué necesitas?</span>
          <span className="campo__d">
            Si ya tienes la figura impresa, o si prefieres pintarla tú, pagas solo la parte que
            hacemos nosotros.
          </span>
          <div className="tarjetas">
            {SERVICIOS.map((v) => (
              <button
                key={v.clave}
                className="op"
                type="button"
                aria-pressed={c.servicio === v.clave}
                onClick={() => set({ servicio: v.clave })}
              >
                <span className="op__t">{v.nombre}</span>
                <span className="op__d">{v.detalle}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="campo">
          <span className="campo__t">{n.personajes}. ¿Cuántos personajes?</span>
          <span className="campo__d">
            Cada personaje extra se trabaja aparte, pero comparte la base y el montaje.
          </span>
          <Contador
            valor={c.personajes}
            min={1}
            max={6}
            etiqueta="personaje"
            cambiar={(n) => set({ personajes: n })}
          />
        </div>

        <div className="campo">
          <span className="campo__t">
            {n.tamano}. ¿Qué tamaño? <i>~{altoCm} cm el personaje</i>
          </span>
          <span className="campo__d">
            La escala mide al personaje, de la planta del pie a la cabeza. La base va debajo y
            suma altura aparte.
          </span>
          <div className="tarjetas">
            {escalas.map((e, i) => (
              <button
                key={e.escala}
                className="op"
                type="button"
                aria-pressed={i === c.escala}
                onClick={() => set({ escala: i })}
              >
                <span className="op__t">{e.escala}</span>
                <span className="op__d">~{e.alturaAprox} cm</span>
                <span className="op__p">desde {soles(e.precioBase)}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="campo">
          <span className="campo__t">{n.base}. ¿Cómo es la base?</span>
          <span className="campo__d">Desde una peana lisa hasta un escenario con ambientación.</span>
          <div className="tarjetas">
            {(precios.bases ?? []).map((b) => (
              <button
                key={b.clave}
                className="op"
                type="button"
                aria-pressed={b.clave === c.base}
                onClick={() => set({ base: b.clave })}
              >
                <span className="op__t">{b.nombre}</span>
                <span className="op__d">{b.detalle}</span>
                <span className="op__p">{b.recargo ? `+${b.recargo}%` : 'incluida'}</span>
              </button>
            ))}
          </div>
        </div>

        {pinta && (
        <div className="campo">
          <span className="campo__t">{n.acabado}. Nivel de acabado</span>
          <div className="tarjetas">
            {(precios.acabados ?? []).map((a) => (
              <button
                key={a.clave}
                className="op"
                type="button"
                aria-pressed={a.clave === c.acabado}
                onClick={() => set({ acabado: a.clave })}
              >
                <span className="op__t">{a.nombre}</span>
                <span className="op__d">{a.detalle}</span>
              </button>
            ))}
          </div>
        </div>
        )}

        <div className="campo">
          <span className="campo__t">
            {n.piezas}. Piezas intercambiables <i>{soles(precios.piezaIntercambiable ?? 0)} c/u</i>
          </span>
          <span className="campo__d">
            Cabezas, manos o armas de repuesto para cambiarle la pose o el gesto.
          </span>
          <Contador
            valor={c.piezasExtra}
            min={0}
            max={8}
            etiqueta="pieza"
            cambiar={(n) => set({ piezasExtra: n })}
          />
        </div>

        {pinta && (
        <div className="campo">
          <span className="campo__t">{n.extras}. Extras</span>
          <div className="extras">
            {(precios.extras ?? []).map((e) => (
              <label className="extra" key={e.clave}>
                <input
                  type="checkbox"
                  checked={c.extras.includes(e.clave)}
                  onChange={(ev) =>
                    set({
                      extras: ev.target.checked
                        ? [...c.extras, e.clave]
                        : c.extras.filter((k) => k !== e.clave),
                    })
                  }
                />
                {e.nombre} <b>+{soles(e.precio)}</b>
              </label>
            ))}
          </div>
        </div>
        )}

        <div className="campo">
          <span className="campo__t">{n.envio}. ¿A dónde la enviamos?</span>
          <div className="tarjetas">
            {(precios.envios ?? []).map((v) => (
              <button
                key={v.clave}
                className="op"
                type="button"
                aria-pressed={v.clave === c.envio}
                onClick={() => set({ envio: v.clave })}
              >
                <span className="op__t">{v.nombre}</span>
                <span className="op__d">{v.detalle}</span>
                <span className="op__p">{v.precio ? soles(v.precio) : 'gratis'}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <aside className="lateral">
        <div className="medidor">
          <div className="medidor__regla">
            {MARCAS.map((cm) => (
              <span key={cm} className="medidor__m" style={{ bottom: `${(cm / ALTO_MAX) * 100}%` }}>
                {cm}
                {cm === ALTO_MAX ? ' cm' : ''}
              </span>
            ))}
          </div>
          <div className="medidor__campo">
            {/* La cota marca lo que llega a la casa: personaje mas base. */}
            <div className="cota" style={{ bottom: `${(r.altoTotal / ALTO_MAX) * 100}%` }}>
              <span>{r.altoTotal} cm</span>
            </div>
            {r.altoBase > 0 && (
              <div
                className="cota cota--suave"
                style={{ bottom: `${(r.altoBase / ALTO_MAX) * 100}%` }}
              />
            )}
            <Escena
              silueta={silueta}
              personajes={c.personajes}
              figuraPct={(r.altoFigura / ALTO_MAX) * 100}
              basePct={(r.altoBase / ALTO_MAX) * 100}
              recargoBase={r.base.recargo ?? 0}
              acabado={c.acabado}
              led={c.extras.includes('led')}
            />
          </div>
        </div>

        <p className="medidor__pie">
          Personaje <b>{r.altoFigura} cm</b>
          {r.altoBase > 0 && (
            <>
              {' · '}base <b>{r.altoBase} cm</b>
            </>
          )}
          {' · '}alto total <b>{r.altoTotal} cm</b>
        </p>

        <div className="boleta">
          <div>
            <div className="boleta__k">Estimado referencial</div>
            <div className={`boleta__v swap${animando ? ' is-out' : ''}`}>
              {soles(r.desde)} – {soles(r.hasta)}
            </div>
            {/* Dicho al lado de la cifra, no en letra chica al final: esta
                calculadora no ha visto la pieza y el precio de verdad sale
                de mirarla. Una cifra sin ese aviso se recuerda como una
                promesa. */}
            <div className="boleta__ref">
              No es una cotización. Es un cálculo con rangos: el precio real sale cuando
              vemos la pieza, y te lo mandamos por escrito.
              {/* `confirmado` se marca en el panel por escala. Estaba en la
                  base y no lo leia nadie: las escalas que casi no se han
                  hecho salian con la misma cara de certeza que las de
                  todos los dias. */}
              {r.esc && r.esc.confirmado === false && (
                <>
                  {' '}
                  En escala {r.esc.escala} hemos hecho pocas piezas, así que este rango puede
                  moverse más de lo normal.
                </>
              )}
            </div>
          </div>

          <div className="boleta__lineas">
            <Linea
              k={`${c.personajes} ${c.personajes > 1 ? 'personajes' : 'personaje'} · escala ${r.esc?.escala}`}
              v={soles(r.figuras)}
            />
            {r.escenario > 0 && <Linea k={r.base.nombre} v={`+ ${soles(r.escenario)}`} />}
            <Linea
              k={`Acabado ${r.acabado.nombre?.toLowerCase()}`}
              v={(r.acabado.factor ?? 1) > 1 ? `× ${r.acabado.factor}` : 'incluido'}
            />
            {r.intercambiables > 0 && (
              <Linea
                k={`${c.piezasExtra} ${c.piezasExtra > 1 ? 'piezas intercambiables' : 'pieza intercambiable'}`}
                v={`+ ${soles(r.intercambiables)}`}
              />
            )}
            {c.extras.map((k) => {
              const e = (precios.extras ?? []).find((x) => x.clave === k)
              return e ? <Linea key={k} k={e.nombre} v={`+ ${soles(e.precio)}`} /> : null
            })}
            <Linea
              k={`Envío · ${r.envio.nombre}`}
              v={r.costoEnvio ? `+ ${soles(r.costoEnvio)}` : 'gratis'}
            />
          </div>

          <div className="boleta__pie">
            <span>
              Adelanto <b>{r.pctAdelanto}% · {soles(r.adelanto)}</b>
            </span>
            <span>
              Entrega <b>{r.semanas} semanas</b>
            </span>
          </div>

          <a
            className="btn btn--cat"
            href={waLink(whatsapp, mensaje)}
            target="_blank"
            rel="noopener noreferrer"
          >
            Enviar por WhatsApp
          </a>
          <p style={{ fontSize: 'var(--paso--1)', opacity: 0.6, margin: 0 }}>
            {precios.nota ??
              'Nada de esto es un compromiso todavía: lo confirmamos por WhatsApp antes de cobrar nada.'}
          </p>
        </div>
      </aside>
    </div>

    {/* El formulario va aqui dentro y no suelto en la pagina para que
        reciba el mismo resumen que el boton de WhatsApp. Antes estaba
        fuera y llegaba una cotizacion sin decir que queria el cliente. */}
    <FormularioCotizacion
      resumen={mensaje}
      desde={r.desde}
      hasta={r.hasta}
      eleccion={{
        personajes: c.personajes,
        alturaCm: r.altoTotal,
        piezasIntercambiables: c.piezasExtra,
        base: c.base,
        acabado: c.acabado,
        envio: c.envio,
        escala: r.esc?.escala,
        servicio: c.servicio,
      }}
    />
    </>
  )
}

function Linea({ k, v }: { k: string; v: string }) {
  return (
    <span className="boleta__l">
      <span>{k}</span>
      <b>{v}</b>
    </span>
  )
}

function Contador({
  valor,
  min,
  max,
  etiqueta,
  cambiar,
}: {
  valor: number
  min: number
  max: number
  etiqueta: string
  cambiar: (n: number) => void
}) {
  return (
    <div className="contador">
      <button
        type="button"
        onClick={() => cambiar(valor - 1)}
        disabled={valor <= min}
        aria-label={`Quitar un ${etiqueta}`}
      >
        −
      </button>
      <output>{valor}</output>
      <button
        type="button"
        onClick={() => cambiar(valor + 1)}
        disabled={valor >= max}
        aria-label={`Añadir un ${etiqueta}`}
      >
        +
      </button>
    </div>
  )
}
