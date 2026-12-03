import { internacional } from './telefono'
import type { Activo, EstadoActivo, EstadoFalla, Rol } from './types'

export type NombreIcono =
  | 'barco' | 'balanza' | 'olla' | 'prensa' | 'gota' | 'vapor' | 'sol' | 'molino' | 'saco' | 'llama' | 'hoja'
  | 'engranaje' | 'bomba' | 'embudo' | 'rayo' | 'faja' | 'tanque' | 'aire' | 'poza' | 'manguera' | 'pieza'
  | 'candado' | 'alerta' | 'check' | 'persona' | 'lupa' | 'lista' | 'casa' | 'ayuda' | 'flecha' | 'salir'
  | 'equipo' | 'reloj' | 'micro' | 'play' | 'pausa' | 'basura' | 'telefono' | 'historial' | 'llave' | 'descarga' | 'calendario'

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
  SECAD: 'sol', MOLIE: 'molino', ENSAQ: 'saco', CALDE: 'llama', PAMA: 'hoja', ACPAM: 'gota',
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
  fuera_de_servicio: { texto: 'Inoperativo', corto: 'Inoperativo', ayuda: 'No funciona. Necesita reparación.' },
}

export const ROLES: Record<Rol, { nombre: string; que: string }> = {
  admin: { nombre: 'Jefe de planta', que: 'Ve todas las áreas, revisa el histórico y decide quién hace qué.' },
  delegado: { nombre: 'Encargado de área', que: 'Cuida las máquinas de su área, atiende y cierra los reportes.' },
  trabajador: { nombre: 'Trabajador interno', que: 'Reporta fallas en segundos, escribiendo o con una nota de voz.' },
}

export const ESTADOS_FALLA: Record<EstadoFalla, { texto: string; corto: string; clase: string }> = {
  abierta: { texto: 'Nuevo, sin atender', corto: 'Nuevo', clase: 'rojo' },
  en_atencion: { texto: 'Lo están atendiendo', corto: 'En atención', clase: 'warn' },
  resuelta: { texto: 'Resuelto', corto: 'Resuelto', clase: 'ok' },
}

/** "hace 5 min", "hace 3 h", "ayer"… */
export function haceCuanto(iso: string) {
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (min < 1) return 'recién'
  if (min < 60) return `hace ${min} min`
  const h = Math.round(min / 60)
  if (h < 24) return `hace ${h} h`
  const d = Math.round(h / 24)
  return d === 1 ? 'ayer' : `hace ${d} días`
}

/** Duración legible: 95 min -> "1 h 35 min" */
export function duracion(desde: string, hasta: string) {
  const min = Math.max(0, Math.round((new Date(hasta).getTime() - new Date(desde).getTime()) / 60000))
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60)
  if (h < 48) return `${h} h${min % 60 ? ` ${min % 60} min` : ''}`
  return `${Math.round(h / 24)} días`
}

export function segundosTexto(s: number) {
  return `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`
}

/** Enlace de WhatsApp (celular con código de país; los antiguos de 9 dígitos son de Perú). */
export function enlaceWhatsapp(celular: string, texto: string) {
  return `https://wa.me/${internacional(celular)}?text=${encodeURIComponent(texto)}`
}

export const SINTOMAS = [
  'Hace un ruido raro',
  'Vibra mucho',
  'Se calienta',
  'Gotea o tiene una fuga',
  'No prende',
  'Huele a quemado',
  'Se trabó o se atascó',
  'Se salió la cadena o la faja',
  'Malla rota o picada',
  'Cayó un objeto extraño',
] as const

export function fechaCorta(iso: string) {
  return new Date(iso).toLocaleString('es-PE', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
}

/** Normaliza texto para buscar: sin tildes, sin "N°", sin ceros a la izquierda ("POZA N°03" -> "poza 3"). */
export function normalizarBusqueda(t: string) {
  return t
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/n\s*[°º.]\s*/g, ' ')
    .replace(/\b0+(\d)/g, '$1')
    .replace(/\s+/g, ' ')
}

/** ¿El texto contiene todas las palabras buscadas? */
export function coincide(texto: string, consulta: string) {
  const palabras = normalizarBusqueda(consulta).split(' ').filter(Boolean)
  if (!palabras.length) return true
  const patron = new RegExp(palabras.map((p) => `(?=.*${p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`).join(''))
  return patron.test(normalizarBusqueda(texto))
}

/** Tiempo promedio entre que se reporta y se resuelve. */
export function promedioSolucion(fs: { fecha: string; resuelto_en: string | null }[]): string | null {
  const conFin = fs.filter((f) => f.resuelto_en)
  if (!conFin.length) return null
  const ms = conFin.reduce((s, f) => s + (new Date(f.resuelto_en!).getTime() - new Date(f.fecha).getTime()), 0) / conFin.length
  return duracion(new Date(0).toISOString(), new Date(ms).toISOString())
}
