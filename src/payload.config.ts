import { postgresAdapter } from '@payloadcms/db-postgres'
import { nodemailerAdapter } from '@payloadcms/email-nodemailer'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { es } from '@payloadcms/translations/languages/es'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Paginas } from './collections/Paginas'
import { Avisos } from './collections/Avisos'
import { Piezas } from './collections/Piezas'
import { Pedidos } from './collections/Pedidos'
import { Resenas } from './collections/Resenas'
import { Solicitudes } from './collections/Solicitudes'
import { Cotizaciones } from './collections/Cotizaciones'
import { Intentos } from './collections/Intentos'
import { Presupuestos } from './collections/Presupuestos'
import { ArchivosModelo, Licencias, Modelos } from './collections/Modelos'
import { Configuracion } from './globals/Configuracion'
import { Costos } from './globals/Costos'
import { Escalas } from './globals/Escalas'
import { Portada } from './globals/Portada'
import { Precios } from './globals/Precios'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Users.slug,
    meta: {
      titleSuffix: ' - Monkeds',
      // El icono de la pestana. Sin esto el navegador sigue enseñando el
      // de Payload, que es lo que se ve en la pestaña aunque el logo de
      // dentro ya sea el nuestro.
      icons: [{ rel: 'icon', type: 'image/svg+xml', url: '/icono-monkeds.svg' }],
    },
    importMap: { baseDir: path.resolve(dirname) },
    // El logotipo de Payload fuera: el panel es de Monkeds. Tras tocar
    // esto hay que correr `npm run payload generate:importmap`.
    components: {
      // Lo primero al entrar: que esta esperando y como va el dinero.
      beforeDashboard: ['@/components/admin/Tablero#Tablero'],
      graphics: {
        Logo: '@/components/admin/Marca#LogoMonkeds',
        Icon: '@/components/admin/Marca#IconoMonkeds',
      },
    },
  },
  i18n: { supportedLanguages: { es }, fallbackLanguage: 'es' },
  // El orden manda en la barra lateral del panel: los grupos salen en el
  // orden en que aparece su primera coleccion. Primero el dia a dia
  // (catalogo y ventas), luego lo digital, el contenido, y al final las
  // herramientas internas y el sistema.
  collections: [Piezas, Solicitudes, Presupuestos, Cotizaciones, Pedidos, Resenas, Modelos, Licencias, ArchivosModelo, Paginas, Avisos, Media, Users, Intentos],
  globals: [Portada, Precios, Costos, Escalas, Configuracion],
  // Carpetas: anade a cada coleccion que las pide la pestana "Carpetas", con
  // vista de cuadricula y miniaturas, y el boton de cambiar de vista.
  folders: { collectionSpecific: true },
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
    /*
     * Payload reescribe este archivo al arrancar siempre que NODE_ENV no
     * sea production. En el servidor eso pasaba al correr las migraciones:
     * el archivo quedaba modificado y el `git pull` del siguiente
     * despliegue se negaba a seguir por no pisar cambios locales.
     *
     * Es un archivo generado y versionado: se actualiza a proposito con
     * `npm run generate:types`, no por sorpresa a medio despliegue.
     */
    autoGenerate: false,
  },
  db: postgresAdapter({
    pool: { connectionString: process.env.DATABASE_URL || '' },
    // En desarrollo Payload empuja los cambios del esquema a la base solo.
    // En produccion NO lo hace a proposito, asi que las tablas tienen que
    // crearse con migraciones. Tras cambiar una coleccion o un campo:
    //   npm run payload migrate:create -- lo-que-cambiaste
    // y en el servidor, antes de arrancar:
    //   npm run payload migrate
    migrationDir: path.resolve(dirname, 'migrations'),
  }),
  sharp,

  // Correo saliente. Solo se usa para avisarnos de las cotizaciones nuevas;
  // a los clientes no les escribimos desde aqui, que para eso esta WhatsApp.
  //
  // Sin SMTP_HOST no se monta el adaptador: Payload escribe los correos en
  // la consola y el sitio funciona igual. Asi en tu PC no hace falta
  // configurar nada, y si un dia Brevo falla, lo que se pierde es el aviso,
  // nunca la cotizacion.
  email: process.env.SMTP_HOST
    ? nodemailerAdapter({
        defaultFromAddress: process.env.SMTP_FROM || 'no-responder@monkeds.com',
        defaultFromName: 'Monkeds',
        transportOptions: {
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT || 587),
          // 587 con STARTTLS es lo normal; 465 es TLS directo.
          secure: Number(process.env.SMTP_PORT || 587) === 465,
          auth: {
            user: process.env.SMTP_USER || '',
            pass: process.env.SMTP_PASS || '',
          },
        },
      })
    : undefined,

  plugins: [],
})
