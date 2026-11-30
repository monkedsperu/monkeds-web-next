import type { Access, FieldAccess } from 'payload'

type Rol = 'superadmin' | 'admin' | 'cliente'

const roles = (user: unknown): Rol[] =>
  ((user as { roles?: Rol[] } | null)?.roles ?? []) as Rol[]

export const esStaff = (user: unknown) =>
  roles(user).some((r) => r === 'admin' || r === 'superadmin')

export const esSuperadmin = (user: unknown) => roles(user).includes('superadmin')

/** Cualquiera puede leer (catalogo publico). */
export const publico: Access = () => true

/** Solo admins y superadmin. */
export const soloStaff: Access = ({ req }) => esStaff(req.user)

/** Solo superadmin: crear/editar administradores, borrar pedidos. */
export const soloSuperadmin: Access = ({ req }) => esSuperadmin(req.user)

/** Staff ve todo; un cliente solo sus propios registros. */
export const staffOPropio =
  (campo: string): Access =>
  ({ req }) => {
    if (esStaff(req.user)) return true
    if (!req.user) return false
    return { [campo]: { equals: req.user.id } }
  }

/** Campo que solo el superadmin puede tocar (ej. roles). */
export const campoSoloSuperadmin: FieldAccess = ({ req }) => esSuperadmin(req.user)
