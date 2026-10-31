import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import seed from '../data/seed.json'
import type { Activo, Catalogo, Etapa, Falla, NuevaFalla, Perfil, Sistema } from './types'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null
/** Sin variables de Supabase la app funciona con datos locales y usuarios de prueba. */
export const modoDemo = !supabase

// ---------------------------------------------------------------------------
// Modo demo: datos del inventario + usuarios de prueba guardados en el navegador
// ---------------------------------------------------------------------------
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
    explicacion: s.explicacion ?? null,
  }))
  const idSistema = new Map(sistemas.map((s) => [s.codigo, s.id]))
  const activos: Activo[] = seed.activos.map((a, i) => {
    const { sistema, ...resto } = a as typeof a & { sistema: string }
    return { id: i + 1, ...resto, sistema_id: idSistema.get(sistema)!, estado: 'operativo' } as Activo
  })
  const cambios = leer<Record<number, Partial<Activo>>>('exalmar-demo-activos', {})
  return { etapas, sistemas, activos: activos.map((a) => (cambios[a.id] ? { ...a, ...cambios[a.id] } : a)) }
}

export const PERFILES_DEMO: Perfil[] = [
  { user_id: 'demo-jefe', email: 'jefe@demo', nombre: 'Ing. Caro', rol: 'admin', etapa_id: null },
  { user_id: 'demo-recep', email: 'recepcion@demo', nombre: 'Rosa (delegada)', rol: 'delegado', etapa_id: 2 },
  { user_id: 'demo-desca', email: 'descarga@demo', nombre: 'Luis (delegado)', rol: 'delegado', etapa_id: 1 },
  { user_id: 'demo-nuevo', email: 'nuevo@demo', nombre: 'Carlos (nuevo)', rol: null, etapa_id: null },
]

function leer<T>(clave: string, porDefecto: T): T {
  try {
    const v = localStorage.getItem(clave)
    return v ? (JSON.parse(v) as T) : porDefecto
  } catch {
    return porDefecto
  }
}
function guardar(clave: string, valor: unknown) {
  try {
    localStorage.setItem(clave, JSON.stringify(valor))
  } catch {
    /* sin almacenamiento: se pierde al recargar */
  }
}

// ---------------------------------------------------------------------------
// API usada por la interfaz
// ---------------------------------------------------------------------------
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

export async function obtenerPerfil(userId: string): Promise<Perfil | null> {
  if (!supabase) return listarPerfilesDemo().find((p) => p.user_id === userId) ?? null
  const { data, error } = await supabase.from('perfiles').select('*').eq('user_id', userId).maybeSingle()
  if (error) throw new Error(error.message)
  return data as Perfil | null
}

function listarPerfilesDemo(): Perfil[] {
  return leer('exalmar-demo-perfiles', PERFILES_DEMO)
}

export async function listarPerfiles(): Promise<Perfil[]> {
  if (!supabase) return listarPerfilesDemo()
  const { data, error } = await supabase.from('perfiles').select('*').order('created_at')
  if (error) throw new Error(error.message)
  return data as Perfil[]
}

export async function actualizarPerfil(userId: string, cambios: Partial<Perfil>): Promise<void> {
  if (!supabase) {
    guardar('exalmar-demo-perfiles', listarPerfilesDemo().map((p) => (p.user_id === userId ? { ...p, ...cambios } : p)))
    return
  }
  const { error } = await supabase.from('perfiles').update(cambios).eq('user_id', userId)
  if (error) throw new Error(error.message)
}

export async function listarFallas(activoId?: number): Promise<Falla[]> {
  if (!supabase) {
    const todas = leer<Falla[]>('exalmar-demo-fallas', [])
    return (activoId ? todas.filter((f) => f.activo_id === activoId) : todas).sort((x, y) => y.fecha.localeCompare(x.fecha))
  }
  let q = supabase.from('fallas').select('*').order('fecha', { ascending: false }).limit(500)
  if (activoId) q = q.eq('activo_id', activoId)
  const { data, error } = await q
  if (error) throw new Error(error.message)
  return data as Falla[]
}

export async function registrarFalla(f: NuevaFalla): Promise<Falla> {
  if (!supabase) {
    const nueva: Falla = { ...f, id: Date.now(), fecha: new Date().toISOString() }
    guardar('exalmar-demo-fallas', [nueva, ...leer<Falla[]>('exalmar-demo-fallas', [])])
    return nueva
  }
  const { data, error } = await supabase.from('fallas').insert(f).select().single()
  if (error) throw new Error(error.message)
  return data as Falla
}

export async function actualizarActivo(id: number, cambios: Partial<Activo>): Promise<void> {
  if (!supabase) {
    const todos = leer<Record<number, Partial<Activo>>>('exalmar-demo-activos', {})
    guardar('exalmar-demo-activos', { ...todos, [id]: { ...todos[id], ...cambios } })
    return
  }
  const { error } = await supabase.from('activos').update(cambios).eq('id', id)
  if (error) throw new Error(error.message)
}
