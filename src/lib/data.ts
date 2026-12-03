import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { armarCelular, validarDocumento, type TipoDocumento } from './telefono'
import type { Activo, Catalogo, Comentario, EstadoActivo, EstadoFalla, Etapa, Falla, NuevaFalla, Perfil, Sistema } from './types'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

// persistSession: la sesión queda guardada en el celular, así la próxima vez entra solo.
export const supabase: SupabaseClient | null =
  url && key ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true } }) : null
/** Sin variables de Supabase la app funciona con datos locales y usuarios de prueba. */
export const modoDemo = !supabase

const BUCKET_VOZ = 'notas-voz'

// ---------------------------------------------------------------------------
// Modo demo: datos del inventario + usuarios de prueba guardados en el navegador
// ---------------------------------------------------------------------------
// seed.json solo se descarga en la versión demo; con Supabase nunca se pide.
async function catalogoDemo(): Promise<Catalogo> {
  const seed = (await import('../data/seed.json')).default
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
  { user_id: 'demo-jefe', email: 'jefe@exalmar.com', nombre: 'Ing. Caro', celular: '900000001', rol: 'admin', etapa_id: null },
  { user_id: 'demo-recep', email: 'recepcion@exalmar.com', nombre: 'Rosa (encargada)', celular: '900000002', rol: 'delegado', etapa_id: 2 },
  { user_id: 'demo-desca', email: 'descarga@exalmar.com', nombre: 'Luis (encargado)', celular: '900000003', rol: 'delegado', etapa_id: 1 },
  { user_id: 'demo-trab', email: 'pedro@gmail.com', nombre: 'Pedro (trabajador)', celular: '987654321', rol: 'trabajador', etapa_id: null },
  { user_id: 'demo-nuevo', email: 'nuevo@gmail.com', nombre: 'Carlos (sin acceso)', celular: null, rol: null, etapa_id: null },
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
// Sesión
// ---------------------------------------------------------------------------
/** Entra con correo y contraseña. */
export async function ingresarCon(correo: string, password: string): Promise<string | null> {
  const email = correo.trim().toLowerCase()
  if (!supabase) {
    const p = listarPerfilesDemo().find((x) => x.email === email)
    if (!p) throw new Error('No encontramos una cuenta con ese correo.')
    return p.user_id
  }
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw new Error('Correo o contraseña incorrectos.')
  return null
}

export interface DatosRegistro {
  nombre: string
  codigoPais: string
  celular: string
  tipoDocumento: string
  numeroDocumento: string
  email: string
  password: string
}

/** Crea la cuenta y entra de una vez. Queda como trabajador interno (solo reporta). */
export async function registrarse(d: DatosRegistro): Promise<string | null> {
  if (d.nombre.trim().length < 3) throw new Error('Escribe tu nombre y apellido.')
  const numero_documento = validarDocumento(d.tipoDocumento, d.numeroDocumento)
  const tipo_documento = d.tipoDocumento as TipoDocumento
  const celular = armarCelular(d.codigoPais, d.celular)
  const email = d.email.trim().toLowerCase()
  if (!email.includes('@')) throw new Error('Escribe tu correo.')
  if (!supabase) {
    const todos = listarPerfilesDemo()
    if (todos.some((p) => p.email === email)) throw new Error('Ese correo ya tiene cuenta. Entra con él.')
    const nuevo: Perfil = { user_id: `demo-${Date.now()}`, email, nombre: d.nombre.trim(), celular, tipo_documento, numero_documento, rol: 'trabajador', etapa_id: null }
    guardar('exalmar-demo-perfiles', [...todos, nuevo])
    return nuevo.user_id
  }
  const { data, error } = await supabase.auth.signUp({
    email,
    password: d.password,
    options: { data: { nombre: d.nombre.trim(), celular, tipo_documento, numero_documento } },
  })
  if (error) {
    if (/registered|exists/i.test(error.message)) throw new Error('Ese correo ya tiene cuenta. Entra con él.')
    if (/rate limit|confirm/i.test(error.message)) throw new Error('Falta un ajuste en Supabase: desactiva "Confirm email" (ver README).')
    if (/password/i.test(error.message)) throw new Error('La contraseña debe tener al menos 6 caracteres.')
    throw new Error(error.message)
  }
  if (!data.session) {
    // Si en Supabase está activo "Confirm email", primero hay que confirmar el correo.
    const { error: e2 } = await supabase.auth.signInWithPassword({ email, password: d.password })
    if (e2) throw new Error('Cuenta creada, pero Supabase pide confirmar el correo. El administrador debe desactivar "Confirm email".')
  }
  return null
}

// ---------------------------------------------------------------------------
// Catálogo y perfiles
// ---------------------------------------------------------------------------
/**
 * Etapas, sistemas y máquinas que el usuario puede ver.
 * El trabajador interno no lee la ficha técnica: recibe solo el nombre y el grupo de las máquinas
 * de las etapas habilitadas (función maquinas_para_reportar de la base de datos), para poder elegirlas al reportar.
 */
export async function cargarCatalogo(rol?: Perfil['rol']): Promise<Catalogo> {
  if (!supabase) return await catalogoDemo()
  const [e, s, a] = await Promise.all([
    supabase.from('etapas').select('*').order('orden'),
    supabase.from('sistemas').select('*').order('orden'),
    rol === 'trabajador'
      ? supabase.rpc('maquinas_para_reportar').order('descripcion')
      : supabase.from('activos').select('*').order('descripcion').range(0, 4999),
  ])
  const error = e.error ?? s.error ?? a.error
  if (error) throw new Error(error.message)
  const activos = (a.data as Partial<Activo>[]).map((x) => ({ ...FICHA_VACIA, ...x }) as Activo)
  return { etapas: e.data as Etapa[], sistemas: s.data as Sistema[], activos }
}

/** Campos de la ficha técnica que el trabajador interno no recibe. */
const FICHA_VACIA: Omit<Activo, 'id' | 'sap' | 'sap_padre' | 'clasificacion' | 'familia' | 'descripcion' | 'linea' | 'sistema_id' | 'estado'> = {
  inv_id: null, placa: null, marca: null, modelo: null, serie: null, dato_tecnico: null, valor: null, unidad_medida: null,
  tipo_dato: null, potencia_kw: null, observacion: null, inventariador: null, fecha_registro: null, foto_url: null, pendientes: null,
}

export async function obtenerPerfil(userId: string): Promise<Perfil | null> {
  if (!supabase) return listarPerfilesDemo().find((p) => p.user_id === userId) ?? null
  const { data, error } = await supabase.from('perfiles').select('*').eq('user_id', userId).maybeSingle()
  if (error) throw new Error(error.message)
  return data as Perfil | null
}

function listarPerfilesDemo(): Perfil[] {
  const guardados = leer<Perfil[]>('exalmar-demo-perfiles', [])
  // se suman los usuarios de prueba nuevos sin perder los cambios guardados
  const ids = new Set(guardados.map((p) => p.user_id))
  return [...guardados.map((p) => ({ ...p, celular: p.celular ?? null })), ...PERFILES_DEMO.filter((p) => !ids.has(p.user_id))]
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

// ---------------------------------------------------------------------------
// Reportes de fallas
// ---------------------------------------------------------------------------
/** Completa campos que no existían en reportes guardados por versiones anteriores. */
function normalizarFalla(f: Partial<Falla> & Pick<Falla, 'id' | 'activo_id' | 'fecha' | 'sintoma'>): Falla {
  return {
    detalle: null, causa_raiz: null, accion: null, horas_parada: null, maquina_parada: false, estado: 'abierta',
    audio_path: null, audio_segundos: null, reportado_por: null, reportado_celular: null, reportado_email: null,
    atendido_por: null, atendido_en: null, solucion: null, resuelto_por: null, resuelto_en: null,
    ...f,
  } as Falla
}

const CLAVE_FALLAS = 'exalmar-demo-fallas'
const fallasDemo = () => leer<Falla[]>(CLAVE_FALLAS, []).map(normalizarFalla)

export async function listarFallas(activoId?: number): Promise<Falla[]> {
  if (!supabase) {
    const todas = fallasDemo()
    return (activoId ? todas.filter((f) => f.activo_id === activoId) : todas).sort((x, y) => y.fecha.localeCompare(x.fecha))
  }
  // Supabase entrega como máximo 1000 filas por consulta: se piden por páginas hasta traer todo.
  const POR_PAGINA = 1000
  const todas: Falla[] = []
  for (let desde = 0; desde < 50_000; desde += POR_PAGINA) {
    let q = supabase.from('fallas').select('*').order('fecha', { ascending: false }).order('id', { ascending: false })
    if (activoId) q = q.eq('activo_id', activoId)
    const { data, error } = await q.range(desde, desde + POR_PAGINA - 1)
    if (error) throw new Error(error.message)
    todas.push(...(data as Falla[]))
    if (data.length < POR_PAGINA) break
  }
  return todas.map(normalizarFalla)
}

export async function registrarFalla(f: NuevaFalla, quien: Perfil | null): Promise<Falla> {
  if (!supabase) {
    const nueva = normalizarFalla({
      ...f,
      id: Date.now(),
      fecha: new Date().toISOString(),
      estado: 'abierta',
      reportado_por: quien?.nombre ?? quien?.email ?? null,
      reportado_celular: quien?.celular ?? null,
      reportado_email: quien?.email ?? null,
      created_by: quien?.user_id ?? null,
    })
    guardar(CLAVE_FALLAS, [nueva, ...fallasDemo()])
    return nueva
  }
  const { data, error } = await supabase.from('fallas').insert(f).select().single()
  if (error) throw new Error(error.message)
  return normalizarFalla(data as Falla)
}

export interface CambioFalla {
  estado: EstadoFalla
  solucion?: string | null
  causa_raiz?: string | null
  horas_parada?: number | null
}

/** Atender, resolver o reabrir un reporte. Quién y cuándo lo pone la base de datos. */
export async function actualizarFalla(f: Falla, c: CambioFalla, quien: Perfil | null): Promise<Falla> {
  if (!supabase) {
    const ahora = new Date().toISOString()
    const nombre = quien?.nombre ?? quien?.email ?? null
    const n: Falla = { ...f, ...c }
    if (c.estado === 'en_atencion') {
      n.atendido_en = f.atendido_en ?? ahora
      n.atendido_por = f.atendido_por ?? nombre
    } else if (c.estado === 'resuelta') {
      n.resuelto_en = ahora
      n.resuelto_por = nombre
      n.atendido_en = f.atendido_en ?? ahora
      n.atendido_por = f.atendido_por ?? nombre
    } else {
      n.resuelto_en = null
      n.resuelto_por = null
    }
    guardar(CLAVE_FALLAS, fallasDemo().map((x) => (x.id === f.id ? n : x)))
    return n
  }
  const { data, error } = await supabase.from('fallas').update(c).eq('id', f.id).select().single()
  if (error) throw new Error(error.message)
  return normalizarFalla(data as Falla)
}

/**
 * Semáforo según los reportes abiertos de la máquina. En Supabase lo calcula la base de datos
 * (trigger); aquí solo se lee. En la demo se calcula y se guarda en el navegador.
 */
export async function semaforoDe(activoId: number): Promise<EstadoActivo> {
  if (!supabase) {
    const abiertas = fallasDemo().filter((f) => f.activo_id === activoId && f.estado !== 'resuelta')
    const estado: EstadoActivo = abiertas.some((f) => f.maquina_parada) ? 'fuera_de_servicio' : abiertas.length ? 'observado' : 'operativo'
    await actualizarActivo(activoId, { estado })
    return estado
  }
  const { data, error } = await supabase.from('activos').select('estado').eq('id', activoId).single()
  if (error) throw new Error(error.message)
  return (data as { estado: EstadoActivo }).estado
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

// ---------------------------------------------------------------------------
// Comentarios de un reporte
// ---------------------------------------------------------------------------
const CLAVE_COMENTARIOS = 'exalmar-demo-comentarios'

export async function listarComentarios(fallaId: number): Promise<Comentario[]> {
  if (!supabase) return leer<Comentario[]>(CLAVE_COMENTARIOS, []).filter((c) => c.falla_id === fallaId)
  const { data, error } = await supabase.from('falla_comentarios').select('*').eq('falla_id', fallaId).order('created_at')
  if (error) throw new Error(error.message)
  return data as Comentario[]
}

/** El nombre del autor lo pone la base de datos; en la demo se toma del perfil. */
export async function comentar(fallaId: number, texto: string, quien: Perfil | null): Promise<Comentario> {
  if (!supabase) {
    const c: Comentario = {
      id: Date.now(), falla_id: fallaId, texto, autor: quien?.nombre ?? quien?.email ?? null,
      created_by: quien?.user_id ?? null, created_at: new Date().toISOString(),
    }
    guardar(CLAVE_COMENTARIOS, [...leer<Comentario[]>(CLAVE_COMENTARIOS, []), c])
    return c
  }
  const { data, error } = await supabase.from('falla_comentarios').insert({ falla_id: fallaId, texto }).select().single()
  if (error) throw new Error(error.message)
  return data as Comentario
}

export async function borrarComentario(id: number): Promise<void> {
  if (!supabase) {
    guardar(CLAVE_COMENTARIOS, leer<Comentario[]>(CLAVE_COMENTARIOS, []).filter((c) => c.id !== id))
    return
  }
  const { error } = await supabase.from('falla_comentarios').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

// ---------------------------------------------------------------------------
// Notas de voz: Supabase Storage (bucket privado) o, en la demo, IndexedDB del navegador
// ---------------------------------------------------------------------------
function tipoBase(tipo: string) {
  const t = tipo.split(';')[0].trim()
  return t.startsWith('audio/') ? t : 'audio/webm'
}

function extension(tipo: string) {
  if (tipo.includes('mp4') || tipo.includes('aac')) return 'm4a'
  if (tipo.includes('ogg')) return 'ogg'
  return 'webm'
}

export async function subirAudio(blob: Blob, userId: string): Promise<string> {
  const nombre = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension(blob.type)}`
  if (!supabase) {
    const clave = `demo:${nombre}`
    await idbGuardar(clave, blob)
    return clave
  }
  const ruta = `${userId}/${nombre}`
  // la nota de voz es lo principal del reporte: con mala señal en planta se reintenta antes de rendirse
  let ultimo = ''
  for (let intento = 1; intento <= 3; intento++) {
    // upsert: false porque el nombre ya es único (upsert pediría permiso de modificar, que no existe).
    // Se manda el tipo sin parámetros ("audio/webm", no "audio/webm;codecs=opus"): el almacenamiento solo acepta audio.
    const { error } = await supabase.storage.from(BUCKET_VOZ).upload(ruta, blob, { contentType: tipoBase(blob.type), upsert: false })
    if (error && /already exists|duplicate/i.test(error.message)) return ruta // ya subió en un intento anterior
    if (!error) return ruta
    ultimo = error.message
    if (/bucket not found/i.test(ultimo)) break // falta configurar el almacenamiento: reintentar no sirve
    await new Promise((r) => setTimeout(r, intento * 1500))
  }
  throw new Error(
    /bucket not found/i.test(ultimo)
      ? 'No se pudo guardar la nota de voz: falta activar el almacenamiento de audios en el sistema. Avisa al administrador. Mientras tanto puedes mandar solo el texto.'
      : 'No se pudo subir la nota de voz (revisa tu señal o el wifi). Tu audio sigue aquí: vuelve a intentarlo o manda solo el texto.',
  )
}

const cacheUrls = new Map<string, string>()
export async function urlAudio(ruta: string): Promise<string | null> {
  if (cacheUrls.has(ruta)) return cacheUrls.get(ruta)!
  let u: string | null = null
  if (ruta.startsWith('demo:')) {
    const b = await idbLeer(ruta)
    u = b ? await comoDataUrl(b) : null
  } else if (supabase) {
    const { data } = await supabase.storage.from(BUCKET_VOZ).createSignedUrl(ruta, 60 * 60)
    u = data?.signedUrl ?? null
  }
  if (u) cacheUrls.set(ruta, u)
  return u
}

function comoDataUrl(b: Blob): Promise<string> {
  return new Promise((ok, mal) => {
    const r = new FileReader()
    r.onload = () => ok(r.result as string)
    r.onerror = () => mal(r.error)
    r.readAsDataURL(b)
  })
}

function idb(): Promise<IDBDatabase> {
  return new Promise((ok, mal) => {
    const r = indexedDB.open('exalmar-demo', 1)
    r.onupgradeneeded = () => r.result.createObjectStore('audios')
    r.onsuccess = () => ok(r.result)
    r.onerror = () => mal(r.error)
  })
}
async function idbGuardar(clave: string, blob: Blob) {
  const db = await idb()
  await new Promise<void>((ok, mal) => {
    const tx = db.transaction('audios', 'readwrite')
    tx.objectStore('audios').put(blob, clave)
    tx.oncomplete = () => ok()
    tx.onerror = () => mal(tx.error)
  })
}
async function idbLeer(clave: string): Promise<Blob | null> {
  try {
    const db = await idb()
    return await new Promise((ok) => {
      const r = db.transaction('audios').objectStore('audios').get(clave)
      r.onsuccess = () => ok((r.result as Blob) ?? null)
      r.onerror = () => ok(null)
    })
  } catch {
    return null
  }
}
