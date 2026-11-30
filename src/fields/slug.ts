import type { Field } from 'payload'

export const slugify = (valor: string): string =>
  valor
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // quita acentos: "Gárgolas" -> "Gargolas"
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)

/** Slug que se autogenera desde `desde` si se deja vacio. */
export const slugField = (desde = 'titulo'): Field => ({
  name: 'slug',
  type: 'text',
  unique: true,
  index: true,
  label: 'URL (slug)',
  admin: {
    position: 'sidebar',
    description: 'Se genera solo desde el titulo. Editalo solo si sabes lo que haces.',
  },
  hooks: {
    beforeValidate: [
      ({ value, data }) => {
        if (typeof value === 'string' && value.length > 0) return slugify(value)
        const fuente = (data as Record<string, unknown> | undefined)?.[desde]
        return typeof fuente === 'string' ? slugify(fuente) : value
      },
    ],
  },
})
