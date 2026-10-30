import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import seed from '../data/seed.json'
import type { Activo, Catalogo, Etapa, Falla, NuevaFalla, Sistema } from './types'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null
export const modoDemo = !supabase

// ---------- Modo demo: datos locales generados desde el inventario ----------
function catalogoDemo(): Catalogo {
  const etapas: Etapa[] = seed.etapas.map((e, i) => ({ id: i + 1, ...e }) as Etapa)
  const idEtapa = new Map(etapas.map((e) => [e.codigo, e.id]))
  const sistemas: Sistema[] = seed.sistemas.map((s, i) => ({
    id: i + 1,
    codigo: s.codigo,
    nombre: s.nombre,
    etapa_id: idEtapa.get(s.etapa)!,
    orden: s.orden,
    descripcion: s.descripcion ?? null,
  }))
  const idSistema = new Map(sistemas.map((s) => [s.codigo, s.id]))
  const activos: Activo[] = seed.activos.map((a, i) => {
    const { sistema, ...resto } = a as typeof a & { sistema: string }
    return { id: i + 1, ...resto, sistema_id: idSistema.get(sistema)!, estado: 'operativo' } as Activo
  })
  return { etapas, sistemas, activos }
}

const CLAVE_FALLAS = 'exalmar-demo-fallas'
function leerFallasDemo(): Falla[] {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_FALLAS) ?? '[]') as Falla[]
  } catch {
    return []
  }
}
function guardarFallasDemo(f: Falla[]) {
  try {
    localStorage.setItem(CLAVE_FALLAS, JSON.stringify(f))
  } catch {
    /* almacenamiento no disponible: se pierde al recargar */
  }
}

// ---------- API usada por la interfaz ----------
export async function cargarCatalogo(): Promise<Catalogo> {
  if (!supabase) return catalogoDemo()
  const [e, s, a] = await Promise.all([
    supabase.from('etapas').select('*').order('orden'),
    supabase.from('sistemas').select('*').order('orden'),
    supabase.from('activos').select('*').order('descripcion').limit(5000),
  ])
  const error = e.error ?? s.error ?? a.error
  if (error) throw new Error(error.message)
  return { etapas: e.data as Etapa[], sistemas: s.data as Sistema[], activos: a.data as Activo[] }
}

export async function listarFallas(activoId?: number): Promise<Falla[]> {
  if (!supabase) {
    const todas = leerFallasDemo()
    return (activoId ? todas.filter((f) => f.activo_id === activoId) : todas).sort((x, y) =>
      y.fecha.localeCompare(x.fecha),
    )
  }
  let q = supabase.from('fallas').select('*').order('fecha', { ascending: false })
  if (activoId) q = q.eq('activo_id', activoId)
  const { data, error } = await q
  if (error) throw new Error(error.message)
  return data as Falla[]
}

export async function registrarFalla(f: NuevaFalla): Promise<Falla> {
  if (!supabase) {
    const todas = leerFallasDemo()
    const nueva: Falla = { ...f, id: Date.now(), fecha: f.fecha ?? new Date().toISOString() }
    guardarFallasDemo([nueva, ...todas])
    return nueva
  }
  const { data, error } = await supabase.from('fallas').insert(f).select().single()
  if (error) throw new Error(error.message)
  return data as Falla
}

export async function actualizarActivo(id: number, cambios: Partial<Activo>): Promise<void> {
  if (!supabase) return // en demo los cambios viven solo en memoria (ver CatalogoProvider)
  const { error } = await supabase.from('activos').update(cambios).eq('id', id)
  if (error) throw new Error(error.message)
}
