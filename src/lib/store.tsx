import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { actualizarActivo, cargarCatalogo, modoDemo, supabase } from './data'
import type { Activo, Catalogo, Etapa, Sistema } from './types'

interface Ctx extends Catalogo {
  cargando: boolean
  error: string | null
  sesion: Session | null
  puedeEditar: boolean
  sistemasDe: (etapaId: number) => Sistema[]
  activosDe: (sistemaId: number) => Activo[]
  sistema: (id: number) => Sistema | undefined
  etapa: (id: number) => Etapa | undefined
  hijos: (a: Activo) => Activo[]
  padre: (a: Activo) => Activo | undefined
  editarActivo: (id: number, cambios: Partial<Activo>) => Promise<void>
}

const Contexto = createContext<Ctx | null>(null)

export function CatalogoProvider({ children }: { children: ReactNode }) {
  const [cat, setCat] = useState<Catalogo>({ etapas: [], sistemas: [], activos: [] })
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [sesion, setSesion] = useState<Session | null>(null)

  useEffect(() => {
    cargarCatalogo()
      .then(setCat)
      .catch((e: Error) => setError(e.message))
      .finally(() => setCargando(false))
  }, [])

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSesion(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSesion(s))
    return () => data.subscription.unsubscribe()
  }, [])

  const editarActivo = useCallback(async (id: number, cambios: Partial<Activo>) => {
    await actualizarActivo(id, cambios)
    setCat((c) => ({ ...c, activos: c.activos.map((a) => (a.id === id ? { ...a, ...cambios } : a)) }))
  }, [])

  const valor = useMemo<Ctx>(() => {
    const porSap = new Map<number, Activo>()
    cat.activos.forEach((a) => a.sap != null && porSap.set(a.sap, a))
    const ordenar = (x: Activo, y: Activo) =>
      x.clasificacion === y.clasificacion
        ? x.descripcion.localeCompare(y.descripcion)
        : x.clasificacion === 'equipo'
          ? -1
          : 1
    return {
      ...cat,
      cargando,
      error,
      sesion,
      puedeEditar: modoDemo || !!sesion,
      sistemasDe: (etapaId) => cat.sistemas.filter((s) => s.etapa_id === etapaId).sort((a, b) => a.orden - b.orden),
      activosDe: (sistemaId) => cat.activos.filter((a) => a.sistema_id === sistemaId).sort(ordenar),
      sistema: (id) => cat.sistemas.find((s) => s.id === id),
      etapa: (id) => cat.etapas.find((e) => e.id === id),
      hijos: (a) => (a.sap == null ? [] : cat.activos.filter((h) => h.sap_padre === a.sap).sort(ordenar)),
      padre: (a) => (a.sap_padre == null ? undefined : porSap.get(a.sap_padre)),
      editarActivo,
    }
  }, [cat, cargando, error, sesion, editarActivo])

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

export function useCatalogo() {
  const c = useContext(Contexto)
  if (!c) throw new Error('useCatalogo fuera de CatalogoProvider')
  return c
}

export function listaPendientes(a: Activo): string[] {
  return a.pendientes ? a.pendientes.split(';').map((p) => p.trim()).filter(Boolean) : []
}

export function nombreCorto(desc: string) {
  return desc.split(' / ')[0]
}
