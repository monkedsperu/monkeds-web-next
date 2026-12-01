'use client'

/**
 * La maqueta del cotizador: lo que el cliente está armando, dibujado.
 *
 * Reacciona a cada decisión del formulario — un personaje más es una silueta
 * más, una base más compleja es un plinto más ancho y más alto, el acabado
 * saca brillos, las luces LED encienden el halo.
 *
 * El alto total (plinto + figura) es siempre el de la escala elegida, así que
 * la cota de la regla sigue diciendo la verdad: lo que gana la base se lo come
 * la figura, igual que en la pieza real.
 */

/* Más de cuatro siluetas se pisan entre ellas; el resto se cuenta. */
const MAX_DIBUJADAS = 4

/* Cuánto del alto total se lleva el plinto: del 3% de una peana lisa al 20%
   de un diorama, que es un bloque con escenografía encima, no una tapa. */
const altoBase = (recargo: number) => 3 + Math.min(Math.max(recargo, 0), 90) * (17 / 90)

/* Los brillos del acabado, en % de la caja de las figuras. */
const BRILLOS: Record<string, { x: number; y: number; px: number; d: number }[]> = {
  medio: [{ x: 60, y: 20, px: 13, d: 0 }],
  premium: [
    { x: 50, y: 8, px: 18, d: 0 },
    { x: 22, y: 30, px: 12, d: 0.6 },
    { x: 78, y: 44, px: 14, d: 1.2 },
    { x: 34, y: 64, px: 9, d: 1.8 },
  ],
}

/* Estrella de cuatro puntas, con las curvas hacia dentro. */
const ESTRELLA = 'M12 0 Q13.6 10.4 24 12 Q13.6 13.6 12 24 Q10.4 13.6 0 12 Q10.4 10.4 12 0 Z'

export function Escena({
  silueta,
  personajes,
  altoPct,
  recargoBase,
  acabado,
  led,
}: {
  silueta: string
  personajes: number
  altoPct: number
  recargoBase: number
  acabado: string
  led: boolean
}) {
  const base = altoBase(recargoBase)
  const dibujadas = Math.min(personajes, MAX_DIBUJADAS)
  const sobran = personajes - dibujadas
  const brillos = BRILLOS[acabado] ?? []

  return (
    <div className="escena" style={{ height: `${altoPct}%` }}>
      {led && <span className="escena__halo" aria-hidden="true" />}

      <div className="escena__figuras" style={{ bottom: `${base}%`, height: `${100 - base}%` }}>
        {Array.from({ length: dibujadas }, (_, i) => (
          <div
            key={i}
            className="escena__fig"
            /* La de adelante entera; las de atrás más chicas y apagadas, que es
               como se ven varias piezas puestas en fila. */
            style={{ height: `${100 - i * 7}%`, opacity: i === 0 ? 1 : 0.6 - i * 0.1, zIndex: 9 - i }}
            dangerouslySetInnerHTML={{ __html: silueta }}
          />
        ))}

        {brillos.map((b, i) => (
          <svg
            key={i}
            className="escena__brillo"
            viewBox="0 0 24 24"
            style={{
              insetInlineStart: `${b.x}%`,
              top: `${b.y}%`,
              width: b.px,
              height: b.px,
              animationDelay: `${b.d}s`,
            }}
            aria-hidden="true"
          >
            <path d={ESTRELLA} />
          </svg>
        ))}

        {sobran > 0 && <span className="escena__mas">+{sobran}</span>}
      </div>

      <div
        className="escena__base"
        data-tipo={recargoBase >= 90 ? 'diorama' : recargoBase >= 45 ? 'escenario' : 'peana'}
        style={{ height: `${base}%`, width: `${46 + (recargoBase / 90) * 44}%` }}
      />
    </div>
  )
}
