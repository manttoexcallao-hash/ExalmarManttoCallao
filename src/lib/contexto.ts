import { createContext, useContext } from 'react'
import type { Activo, Catalogo, Etapa, Perfil, Sistema } from './types'
import type { DatosRegistro } from './data'

export interface Ctx extends Catalogo {
  /** true mientras se revisa si hay sesión */
  iniciando: boolean
  cargando: boolean
  error: string | null
  perfil: Perfil | null
  esJefe: boolean
  /** todas las máquinas de la planta, incluidas las etapas en desarrollo (para el flujograma) */
  activosPlanta: Activo[]
  miEtapa: Etapa | undefined
  /** trabajador interno: solo reporta fallas */
  esTrabajador: boolean
  /** con correo o celular */
  ingresar: (usuario: string, password: string) => Promise<void>
  registrar: (d: DatosRegistro) => Promise<void>
  ingresarDemo: (userId: string) => Promise<void>
  salir: () => Promise<void>
  puedeVerEtapa: (e: Etapa) => boolean
  sistemasDe: (etapaId: number) => Sistema[]
  activosDe: (sistemaId: number) => Activo[]
  sistema: (id: number) => Sistema | undefined
  etapa: (id: number) => Etapa | undefined
  etapaDeActivo: (a: Activo) => Etapa | undefined
  hijos: (a: Activo) => Activo[]
  padre: (a: Activo) => Activo | undefined
  editarActivo: (id: number, cambios: Partial<Activo>) => Promise<void>
  /** actualiza solo la pantalla (cuando la base de datos ya hizo el cambio) */
  actualizarLocal: (id: number, cambios: Partial<Activo>) => void
}

export const Contexto = createContext<Ctx | null>(null)

export function useCatalogo() {
  const c = useContext(Contexto)
  if (!c) throw new Error('useCatalogo fuera de CatalogoProvider')
  return c
}
