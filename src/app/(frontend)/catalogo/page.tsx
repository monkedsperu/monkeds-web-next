import Link from 'next/link'
import type { Metadata } from 'next'
import { getConteos, getPiezas } from '@/lib/datos'
import { PiezaCard } from '@/components/PiezaCard'
import { Cabecera } from '@/components/Secciones'

export const metadata: Metadata = {
  title: 'Catálogo',
  description:
    'Figuras de colección, bustos y dioramas en resina. En stock o por encargo, pintados a mano.',
}

const POR_PAGINA = 12

/** El filtro y la busqueda que hay que arrastrar al cambiar de pagina. */
const pegar = (filtro: string, busca: string) =>
  (filtro !== 'todas' ? `filtro=${encodeURIComponent(filtro)}&` : '') +
  (busca ? `q=${encodeURIComponent(busca)}&` : '')

type Busqueda = { filtro?: string; pagina?: string; q?: string }

/* Cada filtro es una URL de verdad: se puede compartir y Google la indexa. */
const FILTROS = [
  { k: 'todas', t: 'Todas', conteo: 'todas' },
  { k: 'oferta', t: 'En oferta', conteo: 'oferta' },
  { k: 'stock', t: 'En stock', conteo: 'stock' },
  { k: 'encargo', t: 'Por encargo', conteo: 'encargo' },
  { k: 'figura', t: 'Figuras', conteo: 'figura' },
  { k: 'busto', t: 'Bustos', conteo: 'busto' },
  { k: 'diorama', t: 'Dioramas', conteo: 'diorama' },
] as const

export default async function Catalogo({ searchParams }: { searchParams: Promise<Busqueda> }) {
  const { filtro = 'todas', pagina = '1', q } = await searchParams
  const nPagina = Math.max(1, parseInt(pagina, 10) || 1)
  // Lo que escriba el visitante, acotado: la caja de busqueda no es sitio
  // para mandar dos mil caracteres a la base.
  const busca = (q ?? '').trim().slice(0, 60)

  const consulta = {
    pagina: nPagina,
    limite: POR_PAGINA,
    ...(busca ? { busca } : {}),
    ...(filtro === 'oferta' ? { oferta: true } : {}),
    ...(filtro === 'stock' ? { disponibilidad: 'stock' as const } : {}),
    ...(filtro === 'encargo' ? { disponibilidad: 'encargo' as const } : {}),
    ...(['figura', 'busto', 'diorama'].includes(filtro) ? { tipo: filtro } : {}),
  }

  const [resultado, conteos] = await Promise.all([getPiezas(consulta), getConteos()])
  const { docs, totalDocs, page, totalPages } = resultado

  return (
    <section className="seccion">
      <div className="contenedor">
        <Cabecera titulo="El catálogo" ojo={`${totalDocs} ${totalDocs === 1 ? 'pieza' : 'piezas'}`} />

        {/*
          Un formulario GET, sin JavaScript: la busqueda queda en la URL,
          se puede compartir y el boton de atras del navegador funciona
          como la gente espera.
        */}
        <form className="buscacat" action="/catalogo" method="get" role="search">
          {/* El filtro activo viaja con la busqueda: buscar dentro de "En
              oferta" no deberia sacarte de "En oferta". */}
          {filtro !== 'todas' && <input type="hidden" name="filtro" value={filtro} />}
          <input
            type="search"
            name="q"
            defaultValue={busca}
            maxLength={60}
            placeholder="Busca un personaje, una obra…"
            aria-label="Buscar en el catálogo"
          />
          <button className="btn btn--cat" type="submit">
            Buscar
          </button>
          {busca && (
            <Link className="buscacat__limpiar" href={filtro === 'todas' ? '/catalogo' : `/catalogo?filtro=${filtro}`}>
              Quitar «{busca}»
            </Link>
          )}
        </form>

        <div className="filtros">
          {FILTROS.map((f) => {
            const n = conteos[f.conteo as keyof typeof conteos]
            return (
              <Link
                key={f.k}
                className="chip"
                href={f.k === 'todas' ? '/catalogo' : `/catalogo?filtro=${f.k}`}
                aria-pressed={filtro === f.k}
                scroll={false}
              >
                {f.t}
                <b>{n}</b>
              </Link>
            )
          })}
        </div>

        {docs.length === 0 ? (
          <p style={{ color: 'var(--texto-suave)' }}>
            {busca ? `No encontramos nada con «${busca}».` : 'Todavía no hay piezas con ese filtro.'}{' '}
            Mira{' '}
            <Link href="/catalogo" style={{ textDecoration: 'underline' }}>
              el catálogo completo
            </Link>{' '}
            o cuéntanos qué personaje buscas: lo que no está hecho lo hacemos por encargo.
          </p>
        ) : (
          <div className="rejilla">
            {docs.map((p) => (
              <PiezaCard key={p.id} pieza={p} />
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="mas">
            <span className="mas__n">
              Página {page} de {totalPages} · {totalDocs} piezas
            </span>
            <div className="hero__acciones">
              {page && page > 1 && (
                <Link
                  className="btn btn--linea"
                  href={`/catalogo?${pegar(filtro, busca)}pagina=${page - 1}`}
                >
                  Anterior
                </Link>
              )}
              {page && page < totalPages && (
                <Link
                  className="btn btn--linea"
                  href={`/catalogo?${pegar(filtro, busca)}pagina=${page + 1}`}
                >
                  Ver más piezas
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
