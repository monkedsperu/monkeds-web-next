import Link from 'next/link'
import { Icono } from './Iconos'
import { soles } from '@/lib/formato'
import type { Precio } from '@/payload-types'
import { getConfiguracion } from '@/lib/datos'
import { enlaceOculto } from '@/lib/menu'

export function Ojo({ children }: { children: React.ReactNode }) {
  return <span className="ojo">{children}</span>
}

export function Cabecera({ titulo, ojo }: { titulo: string; ojo?: string }) {
  return (
    <div className="cab">
      <h2>{titulo}</h2>
      {ojo && <Ojo>{ojo}</Ojo>}
    </div>
  )
}

export function Cinta() {
  const palabras = [
    'Impresión en resina',
    'Pintado a mano',
    'Modelado 3D',
    'Escalas 1/10 a 1/4',
    'Piezas únicas',
    'Envíos a todo el Perú',
  ]
  const grupo = (
    <div className="cinta__grupo">
      {palabras.map((p) => (
        <span key={p}>{p}</span>
      ))}
    </div>
  )
  return (
    <div className="cinta" aria-hidden="true">
      <div className="cinta__pista">
        {grupo}
        {grupo}
      </div>
    </div>
  )
}

/* Lo que un cliente nuevo necesita saber antes de pagarle a un taller que no conoce.
   Todo verificable: nada de sellos inventados ni de "+1000 clientes felices". */
const GARANTIAS = [
  { ico: 'pincel', t: 'Pintado a mano', d: 'en taller propio' },
  { ico: 'recibo', t: 'Boleta y factura', d: 'empresa formal' },
  { ico: 'camara', t: 'Fotos de cada etapa', d: 'mientras la hacemos' },
  { ico: 'yape', t: 'Adelanto del 50%', d: 'saldo al terminar' },
]

/** Las del panel si las hay; si no, la lista de arriba. */
export function Garantias({
  lista,
}: {
  lista?: { icono: string; titulo: string; detalle?: string | null }[] | null
}) {
  const items =
    lista && lista.length > 0
      ? lista.map((g) => ({ ico: g.icono, t: g.titulo, d: g.detalle ?? '' }))
      : GARANTIAS
  return (
    <ul className="garantias">
      {items.map((g) => (
        <li className="garantia" key={g.t}>
          <Icono nombre={g.ico} grosor={1.5} />
          <span>
            <b>{g.t}</b> {g.d}
          </span>
        </li>
      ))}
    </ul>
  )
}

const SERVICIOS = [
  {
    id: 'figura',
    ico: 'figura',
    t: 'Figura de colección',
    d: 'El proceso completo: buscamos el modelo, imprimimos, pintamos y montamos la base. Tú solo dices el personaje.',
  },
  {
    id: 'impresion',
    ico: 'impresion',
    t: 'Impresión 3D',
    d: 'Ya tienes el STL. Resina fotosensible de alta definición, con limpieza y curado incluidos.',
  },
  {
    id: 'pintado',
    ico: 'pintado',
    t: 'Pintado profesional',
    d: 'Ya tienes la pieza impresa. Imprimado, aerógrafo, pincel seco, sombras y acabados.',
  },
  {
    id: 'modelado',
    ico: 'modelado',
    t: 'Modelado 3D',
    d: 'El modelo no existe todavía. Lo esculpimos desde cero, optimizado para impresión.',
  },
]

export function Servicios({
  precios,
  destino = (id: string) => `/servicios#${id}`,
}: {
  precios: Precio
  destino?: (id: string) => string
}) {
  const menorEscala = (precios.escalas ?? []).reduce(
    (m, e) => (e.precioBase < (m?.precioBase ?? Infinity) ? e : m),
    (precios.escalas ?? [])[0],
  )
  const menorPintado = (precios.pintado ?? [])[0]

  // "desde" delante del numero: asi se lee como un precio, no como una nota al pie.
  const precioDe: Record<string, { pre?: string; p: string; n: string }> = {
    figura: {
      pre: 'desde',
      p: soles(menorEscala?.precioBase ?? 250),
      n: `escala ${menorEscala?.escala ?? '1/10'}`,
    },
    impresion: {
      p: soles(precios.impresion?.precioPorCm3 ?? 2),
      n: 'por cm³ de resina',
    },
    pintado: {
      pre: 'desde',
      p: soles(menorPintado?.precio ?? 120),
      n: `piezas ${menorPintado?.nombre?.toLowerCase() ?? 'pequeñas'}`,
    },
    modelado: { pre: 'desde', p: soles(precios.modelado?.minimo ?? 250), n: 'según complejidad' },
  }

  return (
    <div className="servicios">
      {SERVICIOS.map((s) => (
        <Link className="servicio" id={s.id} key={s.id} href={destino(s.id)}>
          <span className="ico">
            <Icono nombre={s.ico} />
          </span>
          <span className="servicio__t">{s.t}</span>
          <span className="servicio__d">{s.d}</span>
          <span className="servicio__p">
            {precioDe[s.id].pre && <small>{precioDe[s.id].pre} </small>}
            {precioDe[s.id].p} <small>· {precioDe[s.id].n}</small>
          </span>
        </Link>
      ))}
    </div>
  )
}

const PASOS = [
  { ico: 'chat', t: 'Dinos el personaje', d: 'Por WhatsApp, con una foto o solo el nombre.' },
  { ico: 'cubo', t: 'Eliges modelo y escala', d: 'Te mandamos los modelos 3D disponibles y decides pose y tamaño.' },
  { ico: 'recibo', t: 'Presupuesto cerrado', d: 'Precio final antes de empezar. Adelanto del 50%, o 30% sobre S/ 1000.' },
  { ico: 'pincel', t: 'La hacemos', d: 'Impresión, curado, imprimado y pintado. Te mandamos fotos de cada etapa.' },
  { ico: 'camion', t: 'Saldo y envío', d: 'Olva a todo el Perú, recojo en taller o nos vemos en una feria.' },
]

export function Proceso() {
  return (
    <div className="pasos">
      {PASOS.map((p, i) => (
        <div className="paso" key={p.t}>
          <div className="paso__top">
            <span className="paso__nodo">
              <Icono nombre={p.ico} />
            </span>
            <span className="paso__linea" />
          </div>
          <span className="paso__n">0{i + 1}</span>
          <span className="paso__t">{p.t}</span>
          <span className="paso__d">{p.d}</span>
        </div>
      ))}
    </div>
  )
}

export function Datos() {
  const DATOS = [
    {
      ico: 'yape',
      t: 'Yape o transferencia',
      d: 'Sin pasarela ni recargos. Adelanto del 50%, o 30% en piezas sobre S/ 1000. Emitimos boleta y factura.',
    },
    {
      ico: 'reloj',
      t: '2 a 3 semanas',
      d: 'Lo que toma una figura completa, impresa y pintada. Solo impresión o solo pintado, 1 semana. El stock sale de inmediato.',
    },
    {
      ico: 'caja',
      t: 'Olva, recojo o feria',
      d: 'Enviamos a todo el Perú por Olva o Shalom. También puedes recoger en el taller de Breña o coordinar al extranjero.',
    },
    {
      ico: 'lupa',
      t: '¿No está en el catálogo?',
      d: 'Es lo normal: casi todo es por encargo. Si el modelo no existe, lo esculpimos desde cero.',
    },
  ]
  return (
    <div className="datos">
      {DATOS.map((d) => (
        <div className="dato" key={d.t}>
          <span className="dato__ico">
            <Icono nombre={d.ico} />
          </span>
          <span className="dato__cuerpo">
            <span className="dato__t">{d.t}</span>
            <span className="dato__d">{d.d}</span>
          </span>
        </div>
      ))}
    </div>
  )
}

/**
 * El cierre que va al final de casi todas las paginas.
 *
 * Lee la configuracion por su cuenta en vez de recibirla por prop: son ocho
 * llamadas repartidas por el sitio, y `getConfiguracion` esta cacheada por
 * peticion, asi que no cuesta una consulta mas.
 */
export async function CierreWhatsapp({ href }: { href: string }) {
  const config = await getConfiguracion()
  return (
    <section className="seccion" style={{ background: 'var(--fondo-alt)' }}>
      <div className="contenedor cierre">
        <h2>
          ¿Qué personaje
          <br />
          quieres en tu vitrina?
        </h2>
        <p>Mándanos una foto por WhatsApp. Te respondemos en cuanto podamos.</p>
        <div className="hero__acciones">
          <a className="btn btn--wa" href={href} target="_blank" rel="noopener noreferrer">
            <Icono nombre="whatsapp" grosor={1.8} />
            Escribir por WhatsApp
          </a>
          {!enlaceOculto(config, '/cotizar') && (
            <Link className="btn btn--linea" href="/cotizar">
              Arma tu pedido
            </Link>
          )}
        </div>
      </div>
    </section>
  )
}
