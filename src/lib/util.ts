import type { Activo, EstadoActivo, Rol } from './types'

export type NombreIcono =
  | 'barco' | 'balanza' | 'olla' | 'prensa' | 'gota' | 'vapor' | 'sol' | 'molino' | 'saco' | 'llama' | 'hoja'
  | 'engranaje' | 'bomba' | 'embudo' | 'rayo' | 'faja' | 'tanque' | 'aire' | 'poza' | 'manguera' | 'pieza'
  | 'candado' | 'alerta' | 'check' | 'persona' | 'lupa' | 'lista' | 'casa' | 'ayuda' | 'flecha' | 'salir'
  | 'equipo' | 'reloj'

export function listaPendientes(a: Activo): string[] {
  return a.pendientes ? a.pendientes.split(';').map((p) => p.trim()).filter(Boolean) : []
}

/** "POZA N°01 / Almacenar Materia Prima" -> "POZA N°01" */
export function nombreCorto(desc: string) {
  return desc.split(' / ')[0]
}

/** Parte de la descripción que dice para qué sirve, si existe. */
export function paraQueSirve(desc: string) {
  const partes = desc.split(' / ').slice(1)
  const verbo = partes.find((p) => /^(Almacenar|Extraer|Desaguado|Pesar|Guiar|Impulsar|Acumular|Proporcionar|Transmitir|Transportar|Succionar|Medir|Imprimir|Comunicacion|Estabilizar|Colector|Alimentador|Generador|Enfriamiento|Proporciona)/i.test(p))
  return verbo ? verbo.charAt(0).toUpperCase() + verbo.slice(1).toLowerCase() : null
}

/** Título claro para una máquina: si el nombre es solo el lugar (ej. "POZA N°01"), se antepone qué es. */
export function titulo(a: Activo) {
  const corto = capitalizar(nombreCorto(a.descripcion))
  const fam = (a.familia ?? '').trim()
  if (!fam) return corto
  const primera = fam.split(' ')[0].toLowerCase()
  return corto.toLowerCase().replace(/\s/g, '').includes(primera.replace(/\s/g, '')) ? corto : capitalizar(fam)
}

/** Lugar o identificador cuando el título es el tipo de máquina. */
export function subtitulo(a: Activo) {
  const corto = capitalizar(nombreCorto(a.descripcion))
  return titulo(a) === corto ? null : corto
}

export function capitalizar(t: string) {
  const s = t.toLowerCase()
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export const ICONO_ETAPA: Record<string, NombreIcono> = {
  DESCA: 'barco', RECEP: 'balanza', COCCI: 'olla', PRENS: 'prensa', ACEIT: 'gota', EVAPO: 'vapor',
  SECAD: 'sol', MOLIE: 'molino', ENSAQ: 'saco', CALDE: 'llama', PAMA: 'hoja',
}

export function iconoFamilia(familia: string | null): NombreIcono {
  const f = (familia ?? '').toLowerCase()
  if (/cocinador/.test(f)) return 'olla'
  if (/prensa|prestrainer/.test(f)) return 'prensa'
  if (/secador/.test(f)) return 'sol'
  if (/molino/.test(f)) return 'molino'
  if (/caldero/.test(f)) return 'llama'
  if (/evaporador/.test(f)) return 'vapor'
  if (/balanza/.test(f)) return 'balanza'
  if (/separadora|centr[ií]fuga|tricanter/.test(f)) return 'gota'
  if (/tromel|trampa|celda/.test(f)) return 'hoja'
  if (/motor|reductor|tomafuerza|alternador|turbo/.test(f)) return 'engranaje'
  if (/bomba/.test(f)) return 'bomba'
  if (/tolva|tobogan/.test(f)) return 'embudo'
  if (/tablero|variador|estabilizador|impresora|radio|flujometro/.test(f)) return 'rayo'
  if (/transportador/.test(f)) return 'faja'
  if (/tanque|hidroforo|silo/.test(f)) return 'tanque'
  if (/compresor|intercambiador|filtro|neumatico|ciclón|ciclon|enfriador|purificador|manifold|caja de aire/.test(f)) return 'aire'
  if (/poza/.test(f)) return 'poza'
  if (/mangu/.test(f)) return 'manguera'
  if (/desaguador/.test(f)) return 'gota'
  return 'pieza'
}

export const ESTADOS: Record<EstadoActivo, { texto: string; corto: string; ayuda: string }> = {
  operativo: { texto: 'Funciona bien', corto: 'Bien', ayuda: 'La máquina trabaja normal.' },
  observado: { texto: 'En observación', corto: 'Revisar', ayuda: 'Funciona, pero algo no está bien y hay que vigilarla.' },
  fuera_de_servicio: { texto: 'Malograda', corto: 'Parada', ayuda: 'No funciona. Necesita reparación.' },
}

export const ROLES: Record<Rol, { nombre: string; que: string }> = {
  admin: { nombre: 'Jefe de planta', que: 'Ve todas las áreas, revisa los reportes y asigna a los delegados.' },
  delegado: { nombre: 'Delegado de área', que: 'Cuida las máquinas de su área y reporta cuando algo falla.' },
}

export const SINTOMAS = [
  'Hace un ruido raro',
  'Vibra mucho',
  'Se calienta',
  'Gotea o tiene una fuga',
  'No prende',
  'Huele a quemado',
  'Se trabó o se atascó',
] as const

export function fechaCorta(iso: string) {
  return new Date(iso).toLocaleString('es-PE', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
}
