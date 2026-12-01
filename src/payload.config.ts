import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { es } from '@payloadcms/translations/languages/es'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Piezas } from './collections/Piezas'
import { Pedidos } from './collections/Pedidos'
import { Cotizaciones } from './collections/Cotizaciones'
import { ArchivosModelo, Licencias, Modelos } from './collections/Modelos'
import { Aviso } from './globals/Aviso'
import { Configuracion } from './globals/Configuracion'
import { Precios } from './globals/Precios'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Users.slug,
    meta: { titleSuffix: ' - Monkeds' },
    importMap: { baseDir: path.resolve(dirname) },
  },
  i18n: { supportedLanguages: { es }, fallbackLanguage: 'es' },
  collections: [Piezas, Pedidos, Cotizaciones, Modelos, Licencias, ArchivosModelo, Media, Users],
  globals: [Configuracion, Precios, Aviso],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  db: postgresAdapter({
    pool: { connectionString: process.env.DATABASE_URL || '' },
  }),
  sharp,
  plugins: [],
})
