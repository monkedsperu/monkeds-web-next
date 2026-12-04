'use client'

import { useEffect, useState } from 'react'
import { useFormFields } from '@payloadcms/ui'

/**
 * Lo que el cliente puso en la web, al lado de donde lo presupuestas.
 *
 * Enlazar la peticion no servia de nada si para leerla habia que abrirla
 * en otra pestaña: aqui esta lo que eligio, lo que le ofrecimos y lo que
 * escribio, que es justo lo que hay que tener delante mientras se decide
 * el precio.
 */

const soles = (n: number) => 'S/ ' + Math.round(n).toLocaleString('es-PE')

type Solicitud = {
  servicio?: string | null
  escala?: string | null
  presupuesto?: number | null
  estimadoDesde?: number | null
  estimadoHasta?: number | null
  contactoNombre?: string | null
  contactoWhatsapp?: string | null
  mensaje?: string | null
  createdAt?: string | null
}

const SERVICIOS: Record<string, string> = {
  figura: 'Figura de coleccion',
  impresion: 'Solo impresion 3D',
  pintado: 'Solo pintado',
  modelado: 'Modelado 3D',
  clases: 'Clases',
  otro: 'Otro',
}

export function ResumenSolicitud() {
  const id = useFormFields(
    ([fields]) => fields?.cotizacion?.value as number | string | undefined,
  )
  const s = useSolicitud(id)

  if (!id) return null
  if (!s) {
    return (
      <p style={{ fontSize: 12, opacity: 0.6, margin: '0 0 1rem' }}>Leyendo la peticion…</p>
    )
  }

  const filas: [string, string][] = []
  if (s.servicio) filas.push(['Pidio', SERVICIOS[s.servicio] ?? s.servicio])
  if (s.escala && s.escala !== 'indeciso') filas.push(['Escala', s.escala])
  if (s.escala === 'indeciso') filas.push(['Escala', 'No sabia cual'])
  if (s.presupuesto) filas.push(['Dijo tener', soles(s.presupuesto)])
  if (s.estimadoDesde && s.estimadoHasta) {
    filas.push(['Le ofrecimos', `${soles(s.estimadoDesde)} – ${soles(s.estimadoHasta)}`])
  }
  if (s.contactoWhatsapp) filas.push(['WhatsApp', s.contactoWhatsapp])
  if (s.createdAt) {
    filas.push([
      'Escribio el',
      new Date(s.createdAt).toLocaleDateString('es-PE', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
    ])
  }

  return (
    <div className="mk-peticion">
      <div className="mk-peticion__t">Lo que puso en la web</div>
      {filas.length > 0 && (
        <dl>
          {filas.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      )}
      {s.mensaje && <pre>{s.mensaje}</pre>}
    </div>
  )
}

function useSolicitud(id: number | string | undefined) {
  const [traido, setTraido] = useState<{ para: number | string; doc: Solicitud | null }>()

  useEffect(() => {
    if (!id) return
    let vigente = true
    fetch(`/api/solicitudes/${id}?depth=0`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => vigente && setTraido({ para: id, doc: d }))
      .catch(() => vigente && setTraido({ para: id, doc: null }))
    return () => {
      vigente = false
    }
  }, [id])

  return id && traido?.para === id ? traido.doc : null
}
