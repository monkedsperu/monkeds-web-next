import type { CollectionConfig } from 'payload'
import { campoSoloSuperadmin, esStaff, esSuperadmin, soloSuperadmin } from '@/access'

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'Usuario', plural: 'Usuarios' },
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['nombre', 'email', 'roles'],
    group: 'Sistema',
  },
  auth: {
    tokenExpiration: 60 * 60 * 24 * 30,
    maxLoginAttempts: 5,
    lockTime: 10 * 60 * 1000,
  },
  access: {
    // Un cliente solo se ve a si mismo; staff ve a todos.
    read: ({ req }) => {
      if (esStaff(req.user)) return true
      if (!req.user) return false
      return { id: { equals: req.user.id } }
    },
    create: () => true, // registro publico (compra de STL)
    update: ({ req }) => {
      if (esSuperadmin(req.user)) return true
      if (!req.user) return false
      return { id: { equals: req.user.id } }
    },
    delete: soloSuperadmin,
    admin: ({ req }) => esStaff(req.user), // solo staff entra a /admin
  },
  fields: [
    { name: 'nombre', type: 'text', required: true, label: 'Nombre' },
    {
      name: 'roles',
      type: 'select',
      hasMany: true,
      required: true,
      defaultValue: ['cliente'],
      label: 'Roles',
      access: { create: campoSoloSuperadmin, update: campoSoloSuperadmin },
      options: [
        { label: 'Super admin', value: 'superadmin' },
        { label: 'Administrador', value: 'admin' },
        { label: 'Cliente', value: 'cliente' },
      ],
    },
    {
      name: 'whatsapp',
      type: 'text',
      label: 'WhatsApp',
      admin: { description: 'Formato internacional, ej. 51933005573' },
    },
  ],
}
