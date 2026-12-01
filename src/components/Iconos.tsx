import React from 'react'

/** Iconografía de línea propia de Monkeds. Nada de emojis ni de librerías. */
const TRAZOS: Record<string, React.ReactNode> = {
  figura: (
    <>
      <circle cx="16" cy="6.5" r="3" />
      <path d="M11 13.5c0-1.7 1.3-3 3-3h4c1.7 0 3 1.3 3 3v6l-1.5 1.5v4h-7v-4L11 19.5v-6z" />
      <path d="M8 25.5h16l1.5 3H6.5l1.5-3z" />
    </>
  ),
  impresion: (
    <>
      <path d="M6 10V5.5h20V10" />
      <path d="M16 10v9" />
      <path d="M11.5 19.5h9l1.5 7h-12l1.5-7z" />
      <path d="M6 26.5h20" />
      <path d="M12.5 22.5h7M13 25h6" />
    </>
  ),
  pintado: (
    <>
      <path d="M5 17.5l10-4.5 3 3-4.5 10c-.3.7-1.3.8-1.8.2L4.8 19.3c-.6-.5-.5-1.5.2-1.8z" />
      <path d="M18 16l8.5-8.5a2 2 0 0 0-2.8-2.8L15 13" />
      <path d="M23 18.5h4M22 23l3.5 2M24.5 13.5h3.5" />
    </>
  ),
  modelado: (
    <>
      <path d="M16 3l11 6v14l-11 6-11-6V9l11-6z" />
      <path d="M5 9l11 6 11-6M16 15v14" />
    </>
  ),
  chat: (
    <>
      <path d="M27 17c0 5-4.9 9-11 9-1.3 0-2.6-.2-3.8-.5L5 28l2.1-5.1C5.8 21.3 5 19.2 5 17c0-5 4.9-9 11-9s11 4 11 9z" />
      <path d="M12 16h8M12 20h5" />
    </>
  ),
  cubo: (
    <>
      <path d="M16 4l11 6v12l-11 6-11-6V10l11-6z" />
      <path d="M5 10l11 6 11-6M16 16v12" />
    </>
  ),
  recibo: (
    <>
      <path d="M7 4h18v24l-3-2-3 2-3-2-3 2-3-2-3 2V4z" />
      <path d="M12 11h8M12 16h8M12 21h5" />
    </>
  ),
  pincel: (
    <>
      <path d="M24 5c2 2 2 4.5 0 6.5l-8 8-6.5-6.5 8-8c2-2 4.5-2 6.5 0z" />
      <path d="M9.5 13l6.5 6.5-3.5 3.5c-1.5 1.5-4 1.5-5.5 0-1-1-1.3-2.4-1-3.7L9.5 13z" />
      <path d="M6 23c-1 1.5-2 2.5-3.5 3" />
    </>
  ),
  camion: (
    <>
      <path d="M3 9h15v12H3V9z" />
      <path d="M18 13h5.5l3.5 4.5V21H18v-8z" />
      <circle cx="9" cy="24" r="2.5" />
      <circle cx="22" cy="24" r="2.5" />
    </>
  ),
  yape: (
    <>
      <path d="M5 8h22v16H5V8z" />
      <path d="M5 13h22" />
      <path d="M9.5 19h5" />
    </>
  ),
  reloj: (
    <>
      <circle cx="16" cy="16" r="12" />
      <path d="M16 9v7.5l5 3" />
    </>
  ),
  caja: (
    <>
      <path d="M4 10l12-5 12 5-12 5-12-5z" />
      <path d="M4 10v12l12 5 12-5V10" />
      <path d="M16 15v12" />
    </>
  ),
  lupa: (
    <>
      <circle cx="14" cy="14" r="8" />
      <path d="M20 20l7 7" />
    </>
  ),
  ojo: (
    <>
      <path d="M2.5 16S7 8.5 16 8.5 29.5 16 29.5 16 25 23.5 16 23.5 2.5 16 2.5 16z" />
      <circle cx="16" cy="16" r="4" />
    </>
  ),
  check: <path d="M7 16.5l6 6 12-13" />,
  usuario: (
    <>
      <circle cx="16" cy="11" r="5.5" />
      <path d="M5.5 28c0-5.8 4.7-10.5 10.5-10.5S26.5 22.2 26.5 28" />
    </>
  ),
  sol: (
    <>
      <circle cx="16" cy="16" r="6" />
      <path d="M16 3v3M16 26v3M3 16h3M26 16h3M6.8 6.8l2.1 2.1M23.1 23.1l2.1 2.1M25.2 6.8l-2.1 2.1M8.9 23.1l-2.1 2.1" />
    </>
  ),
  luna: <path d="M26 19.5A11.5 11.5 0 0 1 12.5 6 11.5 11.5 0 1 0 26 19.5z" />,
  libro: <path d="M6 4h20v24l-10-5.5L6 28V4z" />,
  instagram: (
    <>
      <rect x="5" y="5" width="22" height="22" rx="6" />
      <circle cx="16" cy="16" r="5.5" />
      <circle cx="22.5" cy="9.5" r="1.3" fill="currentColor" stroke="none" />
    </>
  ),
  tiktok: (
    <path d="M20 5c.6 3.4 2.6 5.3 6 5.7v4c-2.1.2-4-.4-5.9-1.6v7.6c0 5.3-4.2 8.3-8.4 7.2-4.1-1-6.1-5.6-4.5-9.3 1.4-3.2 5-4.5 8-3.7v4.3c-1.9-.6-3.6.4-3.9 2-.3 1.7.9 3.2 2.6 3.2 1.6 0 2.8-1.2 2.8-3V5h3.3z" />
  ),
  facebook: (
    <path d="M18.5 28V17.5H22l.6-4.3h-4.1V10c0-1.2.4-2.1 2.2-2.1H23V4.2c-.4-.1-1.8-.2-3.4-.2-3.4 0-5.6 2-5.6 5.6v3.6H10v4.3h4v10.5h4.5z" />
  ),
  cults: (
    <>
      <path d="M16 3l11 6.5v13L16 29 5 22.5v-13L16 3z" />
      <path d="M16 11l5.5 3.2v6.4L16 23.8l-5.5-3.2v-6.4L16 11z" />
    </>
  ),
  whatsapp: (
    <>
      <path d="M5 27l1.6-5.6A10.7 10.7 0 1 1 11 26L5 27z" />
      <path d="M12.2 13c.3 2.3 2.4 4.4 4.7 4.8l1.2-1.5 2.4 1.2c-.3 1.4-1.6 2.2-3 2-3.7-.6-6.6-3.5-7.2-7.2-.2-1.4.6-2.7 2-3l1.2 2.4-1.3 1.3z" />
    </>
  ),
  chevron: <path d="M8 12l8 8 8-8" />,
  flecha: <path d="M6 16h20M19 9l7 7-7 7" />,
  menu: <path d="M5 10h22M5 16h22M5 22h22" />,
  equis: <path d="M8 8l16 16M24 8L8 24" />,
  camara: (
    <>
      <path d="M4 11.5h5l2.2-3h9.6l2.2 3h5v13H4v-13z" />
      <circle cx="16" cy="17.5" r="4.5" />
    </>
  ),
}

export type NombreIcono = keyof typeof TRAZOS

export function Icono({
  nombre,
  className,
  grosor = 1.6,
}: {
  nombre: NombreIcono | string
  className?: string
  grosor?: number
}) {
  const trazo = TRAZOS[nombre]
  if (!trazo) return null
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth={grosor}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {trazo}
    </svg>
  )
}
