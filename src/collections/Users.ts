import type { CollectionConfig } from 'payload'
import { campoSoloSuperadmin, esStaff, esSuperadmin, soloStaff, soloSuperadmin } from '@/access'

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
    /**
     * Cerrado. Estaba abierto para el registro publico de la tienda de STL,
     * pero esa tienda no existe: no hay registro, ni login, ni pagina de
     * descargas, ni la ruta /api/descargar que menciona Modelos.ts. Era
     * POST /api/users publicado a internet sin honeypot, sin limite y sin
     * captcha, que es justo como se llenaron de bots los formularios de la
     * web anterior.
     *
     * El area de clientes se quito del sitio por el mismo motivo: llevaba a
     * una pagina que no hacia nada. Hoy un STL se compra y se reenvia por
     * WhatsApp, igual que todo lo demas.
     *
     * Para reabrirlo el dia de la tienda: no volver a poner `() => true`.
     * El alta pasa por una ruta propia con los mismos tres filtros que
     * src/app/api/cotizar/route.ts, y esa ruta crea con overrideAccess.
     */
    create: soloStaff,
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
