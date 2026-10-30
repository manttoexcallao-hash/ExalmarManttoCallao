import { createContext, useContext } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { Activo, Catalogo, Etapa, Sistema } from './types'

export type Rol = 'lector' | 'tecnico' | 'admin'

export interface Ctx extends Catalogo {
  cargando: boolean
  error: string | null
  sesion: Session | null
  rol: Rol | null
  puedeEditar: boolean
  sistemasDe: (etapaId: number) => Sistema[]
  activosDe: (sistemaId: number) => Activo[]
  sistema: (id: number) => Sistema | undefined
  etapa: (id: number) => Etapa | undefined
  hijos: (a: Activo) => Activo[]
  padre: (a: Activo) => Activo | undefined
  editarActivo: (id: number, cambios: Partial<Activo>) => Promise<void>
}

export const Contexto = createContext<Ctx | null>(null)

export function useCatalogo() {
  const c = useContext(Contexto)
  if (!c) throw new Error('useCatalogo fuera de CatalogoProvider')
  return c
}
