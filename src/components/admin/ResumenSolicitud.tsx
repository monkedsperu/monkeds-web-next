'use client'

import { useEffect, useState } from 'react'
import { useFormFields } from '@payloadcms/ui'
import { rangoOfrecido } from '@/lib/solicitud'

/**
 * Lo que el cliente puso en la web, en la barra lateral.
 *
 * En la barra y no dentro de una pestaña porque hace falta mirarlo
 * mientras se rellena cualquiera de las tres: tenerlo en una sola obliga
 * a ir y volver, que es justo lo que no se hace y por eso se presupuesta
 * sin mirar lo que el cliente pidio.
 *
 * Lo que el cliente dijo y tu has puesto distinto sale marcado. No es que
 * este mal cambiarlo (a veces la escala que pidio no cabe en su
 * presupuesto), pero tiene que ser a proposito y no por descuido.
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
  const campos = useFormFields(([fields]) => ({
    id: fields?.cotizacion?.value as number | string | undefined,
    cliente: (fields?.cliente?.value as string) ?? '',
    whatsapp: (fields?.clienteWhatsapp?.value as string) ?? '',
    escala: (fields?.escala?.value as string) ?? '',
  }))
  const s = useSolicitud(campos.id)
  const [abierto, setAbierto] = useState(false)

  if (!campos.id) return null
  if (!s) {
    return (
      <div className="field-type">
        <label className="field-label">De la web</label>
        <p style={{ fontSize: 12, opacity: 0.6, margin: 0 }}>Leyendo…</p>
      </div>
    )
  }

  const rango = rangoOfrecido(s)
  // Lo que el cliente dijo, y si tu lo has dejado distinto.
  const filas: { k: string; v: string; difiere?: boolean }[] = []
  if (s.servicio) filas.push({ k: 'Pidio', v: SERVICIOS[s.servicio] ?? s.servicio })
  if (s.escala && s.escala !== 'indeciso') {
    filas.push({ k: 'Escala', v: s.escala, difiere: !!campos.escala && campos.escala !== s.escala })
  }
  if (s.escala === 'indeciso') filas.push({ k: 'Escala', v: 'No sabia cual' })
  if (s.contactoNombre) {
    filas.push({
      k: 'Cliente',
      v: s.contactoNombre,
      difiere: !!campos.cliente && campos.cliente !== s.contactoNombre,
    })
  }
  if (s.contactoWhatsapp) {
    filas.push({
      k: 'WhatsApp',
      v: s.contactoWhatsapp,
      difiere: !!campos.whatsapp && campos.whatsapp !== s.contactoWhatsapp,
    })
  }
  if (s.presupuesto) filas.push({ k: 'Dijo tener', v: soles(s.presupuesto) })
  if (rango) filas.push({ k: 'Le ofrecimos', v: `${soles(rango.desde)} – ${soles(rango.hasta)}` })
  if (s.createdAt) {
    filas.push({
      k: 'Escribio el',
      v: new Date(s.createdAt).toLocaleDateString('es-PE', { day: 'numeric', month: 'long' }),
    })
  }

  return (
    <div className="field-type mk-peticion">
      <label className="field-label">De la web</label>

      <dl>
        {filas.map((f) => (
          <div key={f.k} className={f.difiere ? 'difiere' : undefined}>
            <dt>{f.k}</dt>
            <dd>
              {f.v}
              {f.difiere && <span title="Lo has cambiado">lo cambiaste</span>}
            </dd>
          </div>
        ))}
      </dl>

      {s.mensaje && (
        <>
          <button type="button" onClick={() => setAbierto((v) => !v)}>
            {abierto ? 'Ocultar lo que escribio' : 'Ver lo que escribio'}
          </button>
          {abierto && <pre>{s.mensaje}</pre>}
        </>
      )}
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
