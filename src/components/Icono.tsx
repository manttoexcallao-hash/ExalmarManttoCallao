import type { NombreIcono } from '../lib/util'

const TRAZOS: Record<NombreIcono, string> = {
  barco: 'M3 16l2 4h14l2-4H3zM12 4v12M12 4l6 9h-6',
  balanza: 'M12 4v16M5 20h14M6 8h12M6 8l-3 6h6l-3-6zM18 8l-3 6h6l-3-6z',
  olla: 'M4 10h16v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-6zM2 10h20M8 7c0-1 1-2 1-3M12 7c0-1 1-2 1-3M16 7c0-1 1-2 1-3',
  prensa: 'M5 3h14v4H5zM12 7v4M7 11h10v3H7zM4 20h16M6 14v6M18 14v6',
  gota: 'M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z',
  vapor: 'M8 3c-2 2 2 4 0 6M12 3c-2 2 2 4 0 6M16 3c-2 2 2 4 0 6M4 13h16v7H4z',
  sol: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2',
  molino: 'M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM12 10V3l4 3-4 4M14 12h7l-3 4-4-4M12 14v7l-4-3 4-4M10 12H3l3-4 4 4',
  saco: 'M8 3h8l-1 3c3 2 5 5 5 9a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5c0-4 2-7 5-9L8 3z',
  llama: 'M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-3-1-5 1-8z',
  hoja: 'M5 19C5 11 11 5 20 5c0 9-6 15-14 15M5 19l7-7',
  engranaje: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 2v3M12 19v3M4.9 4.9 7 7M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1',
  bomba: 'M10 7a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM10 13l3-3M16 13h5M10 7V3h6',
  embudo: 'M3 4h18l-7 8v6l-4 2v-8L3 4z',
  rayo: 'M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM13 6l-4 6h4l-2 6',
  faja: 'M5 9h14a3 3 0 0 1 0 6H5a3 3 0 0 1 0-6zM9 6h6l-2-2M15 18H9l2 2',
  tanque: 'M5 5c0-1.4 3-2.5 7-2.5s7 1.1 7 2.5-3 2.5-7 2.5S5 6.4 5 5zM5 5v14c0 1.4 3 2.5 7 2.5s7-1.1 7-2.5V5',
  aire: 'M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h7',
  poza: 'M3 6v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6M3 11c2 0 2 1.5 4.5 1.5S10 11 12 11s2 1.5 4.5 1.5S19 11 21 11',
  manguera: 'M4 20c0-6 4-6 8-6s8 0 8-6V4M16 4h8',
  pieza: 'M12 2l9 5v10l-9 5-9-5V7zM12 12l9-5M12 12v10M12 12 3 7',
  candado: 'M7 11h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2zM8 11V7a4 4 0 0 1 8 0v4',
  alerta: 'M12 3l10 18H2L12 3zM12 10v4M12 17v.5',
  check: 'M4 12l5 5L20 6',
  persona: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21c0-4 4-6 8-6s8 2 8 6',
  lupa: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5',
  lista: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
  casa: 'M3 11l9-8 9 8M5 10v10h14V10',
  ayuda: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.7M12 17v.5',
  flecha: 'M5 12h14M13 6l6 6-6 6',
  salir: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h11',
  equipo: 'M9 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM2 20c0-3 3-5 7-5s7 2 7 5M17 5a3 3 0 0 1 0 6M19 15c2 .6 3 2 3 5',
  reloj: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',
  micro: 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3M9 21h6',
  play: 'M7 4l13 8-13 8V4z',
  pausa: 'M7 4h3v16H7zM14 4h3v16h-3z',
  basura: 'M4 7h16M10 11v6M14 11v6M5 7l1 13h12l1-13M9 7V4h6v3',
  telefono: 'M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z',
  historial: 'M3 12a9 9 0 1 0 3-6.7M3 4v5h5M12 7v5l3 2',
  llave: 'M14.5 6.5a4 4 0 0 1 5 5l-2 2-5-5 2-2zM12.5 8.5 4 17v3h3l8.5-8.5M7 17l2 2',
  descarga: 'M12 3v12M7 10l5 5 5-5M4 19h16',
  calendario: 'M5 5h14a1 1 0 0 1 1 1v14H4V6a1 1 0 0 1 1-1zM4 10h16M8 3v4M16 3v4',
}

export default function Icono({ nombre, tam = 24, className }: { nombre: NombreIcono; tam?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={tam}
      height={tam}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d={TRAZOS[nombre]} />
    </svg>
  )
}
