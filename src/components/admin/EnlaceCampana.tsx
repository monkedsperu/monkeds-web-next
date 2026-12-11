'use client'

import { useState } from 'react'
import { useAllFormFields } from '@payloadcms/ui'
import { BloqueEnlace, SinEnlace } from './BloqueEnlace'
import { slugify } from '@/fields/slug'
import { SITIO } from '@/lib/sitio'

/**
 * El enlace que se pega en la publicacion, con la campaña dentro.
 *
 * El tablero dice "Instagram, cuarenta consultas". Lo que hace falta saber
 * es que publicacion de Instagram, porque una cosa es repetir el reel que
 * funciono y otra repetir los otros nueve.
 *
 * La receta para armar estas direcciones a mano esta escrita en DESPLIEGUE.md
 * y no se va a seguir cada vez que se publique algo: son tres parametros,
 * hay que acordarse de los nombres exactos y una letra mal escrita manda la
 * visita al cajon de los desconocidos. Esto lo escribe bien y se copia de un
 * clic.
 *
 * Los nombres que pone (instagram, tiktok, facebook, whatsapp) son los que
 * el embudo ya reconoce, asi que la campaña aparece junto a su red en la
 * tabla en vez de salir como un canal nuevo.
 */

const REDES = [
  { clave: 'instagram', nombre: 'Instagram', medio: 'social' },
  { clave: 'tiktok', nombre: 'TikTok', medio: 'social' },
  { clave: 'facebook', nombre: 'Facebook', medio: 'social' },
  { clave: 'whatsapp', nombre: 'WhatsApp', medio: 'estado' },
  { clave: 'youtube', nombre: 'YouTube', medio: 'video' },
]

export function EnlaceCampana() {
  const [estado] = useAllFormFields()
  const [red, setRed] = useState(REDES[0]!.clave)
  const [campana, setCampana] = useState('')

  const slug = estado?.slug?.value

  /* Una pieza recien creada todavia no tiene slug: se genera al guardar.
     Sin el no hay direccion que armar. */
  if (typeof slug !== 'string' || !slug) {
    return (
      <SinEnlace
        etiqueta="Enlace para publicar"
        texto="Guarda la pieza y aquí sale el enlace con la campaña, listo para pegar en tu publicación."
      />
    )
  }

  const elegida = REDES.find((r) => r.clave === red) ?? REDES[0]!
  /* La campaña pasa por el mismo slugify que las URLs del sitio: "Navidad
     2026" se convierte en "navidad-2026". Un espacio o un acento en un
     parametro se escapa y acaba leyendose peor en la tabla. */
  const limpia = slugify(campana)

  const url =
    `${SITIO}/pieza/${slug}` +
    `?utm_source=${elegida.clave}` +
    `&utm_medium=${elegida.medio}` +
    (limpia ? `&utm_campaign=${limpia}` : '')

  const control: React.CSSProperties = {
    fontSize: 13,
    padding: '7px 9px',
    borderRadius: 4,
    border: '1px solid var(--theme-elevation-150)',
    background: 'var(--theme-elevation-50)',
    color: 'var(--theme-elevation-800)',
  }

  return (
    <div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
        <select
          value={red}
          onChange={(e) => setRed(e.target.value)}
          aria-label="Dónde lo vas a publicar"
          style={{ ...control, flex: '0 0 auto' }}
        >
          {REDES.map((r) => (
            <option key={r.clave} value={r.clave}>
              {r.nombre}
            </option>
          ))}
        </select>
        <input
          value={campana}
          onChange={(e) => setCampana(e.target.value)}
          placeholder="navidad, reel-del-martes, sorteo…"
          aria-label="Nombre de la campaña"
          style={{ ...control, flex: '1 1 180px', minWidth: 0 }}
        />
      </div>

      <BloqueEnlace
        etiqueta="Enlace para publicar"
        url={url}
        nota={
          'Un nombre distinto por publicación y el tablero te dice cuál te trajo clientes, no solo qué red. ' +
          'Quien entre por aquí queda marcado el resto de su visita, aunque luego dé una vuelta por el catálogo ' +
          'antes de escribirte.'
        }
      />
    </div>
  )
}
