/*
 * Celulares y documentos de identidad, para personal peruano y extranjero.
 * El celular se guarda con su código de país, solo dígitos (ej. 51987654321, 584121234567).
 * Los números antiguos de 9 dígitos se toman como peruanos.
 */

export interface Pais { codigo: string; nombre: string; min: number; max: number }

export const PAISES: Pais[] = [
  { codigo: '51', nombre: 'Perú', min: 9, max: 9 },
  { codigo: '58', nombre: 'Venezuela', min: 10, max: 10 },
  { codigo: '57', nombre: 'Colombia', min: 10, max: 10 },
  { codigo: '593', nombre: 'Ecuador', min: 9, max: 9 },
  { codigo: '591', nombre: 'Bolivia', min: 8, max: 8 },
  { codigo: '56', nombre: 'Chile', min: 9, max: 9 },
  { codigo: '54', nombre: 'Argentina', min: 10, max: 11 },
  { codigo: '55', nombre: 'Brasil', min: 10, max: 11 },
  { codigo: '595', nombre: 'Paraguay', min: 9, max: 9 },
  { codigo: '598', nombre: 'Uruguay', min: 8, max: 8 },
  { codigo: '507', nombre: 'Panamá', min: 8, max: 8 },
  { codigo: '52', nombre: 'México', min: 10, max: 10 },
  { codigo: '1', nombre: 'EE. UU. / Canadá', min: 10, max: 10 },
  { codigo: '34', nombre: 'España', min: 9, max: 9 },
]

/** Une código de país y número. Devuelve solo dígitos o lanza un error claro. */
export function armarCelular(codigo: string, numero: string): string {
  const pais = PAISES.find((p) => p.codigo === codigo)
  let d = numero.replace(/\D/g, '')
  if (pais && d.startsWith(codigo) && d.length > pais.max) d = d.slice(codigo.length) // ya escribió el código
  if (!pais) {
    if (d.length < 6 || d.length > 14) throw new Error('Revisa tu número de celular.')
    return codigo + d
  }
  if (d.length < pais.min || d.length > pais.max) {
    const cuantos = pais.min === pais.max ? `${pais.min}` : `${pais.min} a ${pais.max}`
    throw new Error(`El celular de ${pais.nombre} debe tener ${cuantos} dígitos (sin el +${pais.codigo}).`)
  }
  if (codigo === '51' && !d.startsWith('9')) throw new Error('El celular peruano empieza con 9.')
  return codigo + d
}

/** Para lo que se escribe en Equipo: 9 dígitos = Perú; con más dígitos se asume que incluye el código. */
export function normalizarCelular(t: string): string {
  const d = t.replace(/\D/g, '')
  if (!d) return ''
  if (d.length === 9) return `51${d}`
  return d
}

export function celularValido(c: string) {
  return /^\d{8,15}$/.test(c)
}

/** Número internacional (dígitos) aunque esté guardado con el formato antiguo de 9 dígitos. */
export function internacional(c: string): string {
  const d = c.replace(/\D/g, '')
  return d.length === 9 ? `51${d}` : d
}

/** Cómo se muestra: los peruanos como 987 654 321; los extranjeros con su +código. */
export function mostrarCelular(c: string): string {
  const d = internacional(c)
  if (d.startsWith('51') && d.length === 11) return d.slice(2).replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3')
  const pais = [...PAISES].sort((a, b) => b.codigo.length - a.codigo.length).find((p) => d.startsWith(p.codigo))
  const resto = pais ? d.slice(pais.codigo.length) : d
  return `+${pais ? pais.codigo + ' ' : ''}${resto.replace(/(\d{3})(?=\d{3,})/g, '$1 ')}`
}

export const telHref = (c: string) => `tel:+${internacional(c)}`

// ---------------------------------------------------------------------------
// Documento de identidad
// ---------------------------------------------------------------------------
export type TipoDocumento = 'DNI' | 'CE' | 'PTP' | 'PAS' | 'CED'

export const DOCUMENTOS: { tipo: TipoDocumento; nombre: string; ayuda: string; patron: RegExp }[] = [
  { tipo: 'DNI', nombre: 'DNI', ayuda: '8 dígitos', patron: /^\d{8}$/ },
  { tipo: 'CE', nombre: 'Carné de extranjería', ayuda: '9 a 12 caracteres', patron: /^[A-Z0-9]{9,12}$/ },
  { tipo: 'PTP', nombre: 'PTP / CPP (permiso temporal)', ayuda: '9 a 12 caracteres', patron: /^[A-Z0-9]{9,12}$/ },
  { tipo: 'PAS', nombre: 'Pasaporte', ayuda: '6 a 12 letras o números', patron: /^[A-Z0-9]{6,12}$/ },
  { tipo: 'CED', nombre: 'Cédula de otro país', ayuda: '5 a 15 letras o números', patron: /^[A-Z0-9]{5,15}$/ },
]

export const nombreDocumento = (t: string | null | undefined) => DOCUMENTOS.find((d) => d.tipo === t)?.nombre ?? t ?? ''

/** Limpia y valida el número del documento según su tipo. */
export function validarDocumento(tipo: string, numero: string): string {
  const doc = DOCUMENTOS.find((d) => d.tipo === tipo)
  if (!doc) throw new Error('Elige tu tipo de documento.')
  const n = numero.toUpperCase().replace(/[\s.-]/g, '')
  if (!doc.patron.test(n)) throw new Error(`Revisa tu ${doc.nombre}: debe tener ${doc.ayuda}.`)
  return n
}
