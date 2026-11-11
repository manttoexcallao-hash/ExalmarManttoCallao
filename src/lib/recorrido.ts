import { GUIAS, type Guia, type TipoAnimacion } from './mantenimiento'
import type { Activo } from './types'

/*
 * Recorrido detallado de la Fase 1 (Descarga y Recepción), máquina por máquina,
 * según la visita guiada a la Planta Callao del 10/11/2026.
 */

export interface PasoRecorrido {
  id: string
  etapa: 'DESCA' | 'RECEP'
  titulo: string
  /** una frase que entienda cualquiera */
  resumen: string
  animacion: TipoAnimacion
  guia?: Guia
  /** qué máquinas del inventario pertenecen a este paso */
  sistemas: string[]
  familia?: RegExp
  descripcion?: RegExp
  datos?: [string, string][]
}

export const RECORRIDO: PasoRecorrido[] = [
  {
    id: 'chata', etapa: 'DESCA', titulo: 'La chata y sus motores', animacion: 'motor', guia: GUIAS.motorCombustion,
    resumen: 'Una planta flotante (chata) se pega al barco. Sus motores dan la fuerza para descargar.',
    sistemas: ['GEPOT'],
    datos: [['Motores', 'C-18 (línea Norte) y Doosan (línea Sur)'], ['Comunicación', 'Por radio con el operador de tolva']],
  },
  {
    id: 'vacio', etapa: 'DESCA', titulo: 'Vacío y aire a presión', animacion: 'compresor', guia: GUIAS.compresor,
    resumen: 'Una bomba hace vacío para jalar el pescado y un compresor lo empuja con aire (sistema Fishman).',
    sistemas: ['BOMVA', 'COMPR', 'SINEU'],
  },
  {
    id: 'bodegas', etapa: 'DESCA', titulo: 'Agua de mar a las bodegas', animacion: 'manguera',
    resumen: 'Se mete agua de mar a las bodegas del barco para que el pescado fluya. Esa agua trae basura de la bahía.',
    sistemas: ['IBODE'],
    datos: [['Ojo', 'Con el agua llegan plásticos, madera, fierro y piedras: dañan las mallas']],
  },
  {
    id: 'mangueras', etapa: 'DESCA', titulo: 'Mangueras y tanques de transferencia', animacion: 'tanque', guia: GUIAS.tanque,
    resumen: 'El pescado viaja con agua por mangueras y tubería aérea; los tanques A, B y C se turnan para llenarse y vaciarse.',
    sistemas: ['TRAMP'],
    datos: [['Tubería', 'De HDPE, va por arriba porque cruza la avenida'], ['Por qué arriba', 'Si se rompiera bajo la pista, se regaría el pescado y pararía el tráfico']],
  },
  {
    id: 'rotativo', etapa: 'RECEP', titulo: 'Desaguador rotativo', animacion: 'rotativo', guia: GUIAS.desaguadorRotativo,
    resumen: 'Un cilindro con malla gira y bota casi toda el agua (80–90 %). Es el primer filtro.',
    sistemas: ['DESAG'], familia: /rotativo/i,
  },
  {
    id: 'vibratorio', etapa: 'RECEP', titulo: 'Desaguador vibratorio', animacion: 'vibratorio', guia: GUIAS.desaguadorVibratorio,
    resumen: 'Una malla sobre resortes tiembla y el pescado suelta el agua que le quedaba.',
    sistemas: ['DESAG'], familia: /vibratorio/i,
  },
  {
    id: 'malla', etapa: 'RECEP', titulo: 'Transportador de malla', animacion: 'malla', guia: GUIAS.transportadorMalla,
    resumen: 'Una faja de malla con paletas sube el pescado unos 25 m y lo sacude por última vez.',
    sistemas: ['TRAMA'], familia: /malla/i,
  },
  {
    id: 'pretolva', etapa: 'RECEP', titulo: 'Pre-tolva', animacion: 'tolva', guia: GUIAS.pretolva,
    resumen: 'Un embudo grande junta el pescado antes de pesarlo.',
    sistemas: ['SPESA'], descripcion: /pre tolva/i,
  },
  {
    id: 'pesaje', etapa: 'RECEP', titulo: 'Tolvas de pesaje', animacion: 'balanza', guia: GUIAS.tolvaPesaje,
    resumen: 'Dos balanzas pesan el pescado por tandas. Con ese peso se le paga al barco.',
    sistemas: ['SPESA'], descripcion: /tolva pesaje/i,
  },
  {
    id: 'cabina', etapa: 'RECEP', titulo: 'Cabina de control', animacion: 'tablero', guia: GUIAS.tablero,
    resumen: 'Desde aquí 2 operadores ven por cámaras cómo llega el pescado y prenden o paran cada máquina.',
    sistemas: ['TELEC'],
    datos: [['Fin de la descarga', 'Cuando el agua del tubo pasa de roja a transparente, se avisa a la chata para cortar']],
  },
  {
    id: 'toboganes', etapa: 'RECEP', titulo: 'Toboganes', animacion: 'tobogan', guia: GUIAS.tobogan,
    resumen: 'El pescado pesado baja solito, por gravedad, a la poza que se elija.',
    sistemas: ['TOBOG'],
  },
  {
    id: 'pozas', etapa: 'RECEP', titulo: 'Pozas de almacenamiento', animacion: 'poza', guia: GUIAS.poza,
    resumen: 'Seis piscinas guardan el pescado. Lo que gotea (sanguaza) también se aprovecha.',
    sistemas: ['POALM'], familia: /poza/i,
  },
  {
    id: 'extractores', etapa: 'RECEP', titulo: 'Tornillos extractores', animacion: 'tornillo', guia: GUIAS.extractor,
    resumen: 'Un tornillo gigante en el fondo de cada poza va sacando el pescado.',
    sistemas: ['POALM'], familia: /helicoidal/i,
  },
  {
    id: 'colectores', etapa: 'RECEP', titulo: 'Colectores', animacion: 'tornillo', guia: GUIAS.colector,
    resumen: 'Otros tornillos juntan lo que sale de todas las pozas en una sola línea.',
    sistemas: ['TMECA'],
  },
  {
    id: 'cocinas', etapa: 'RECEP', titulo: 'Bomba Lamella o elevador de rastras', animacion: 'bomba', guia: GUIAS.bombaLamella,
    resumen: 'Una bomba (o un elevador con paletas) sube el pescado a las cocinas. Aquí termina la Fase 1.',
    sistemas: ['ALIME', 'TRAMA'], descripcion: /lamella|rastra/i,
  },
]

export function maquinasDelPaso(p: PasoRecorrido, activos: Activo[], codigoSistema: (a: Activo) => string | undefined) {
  const sistemas = new Set(p.sistemas)
  return activos.filter((a) => {
    if (a.clasificacion !== 'equipo') return false
    const cod = codigoSistema(a)
    if (!cod || !sistemas.has(cod)) return false
    if (p.familia && !p.familia.test(a.familia ?? '')) return false
    if (p.descripcion && !p.descripcion.test(a.descripcion)) return false
    return true
  })
}
