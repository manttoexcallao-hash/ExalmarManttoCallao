import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { actualizarActivo, cargarCatalogo, ingresarCon, modoDemo, obtenerPerfil, registrarse, supabase, type DatosRegistro } from './data'
import { Contexto, type Ctx } from './contexto'
import type { Activo, Catalogo, Perfil } from './types'

const VACIO: Catalogo = { etapas: [], sistemas: [], activos: [] }
const CLAVE_DEMO = 'exalmar-demo-sesion'

export function CatalogoProvider({ children }: { children: ReactNode }) {
  const [cat, setCat] = useState<Catalogo>(VACIO)
  const [perfil, setPerfil] = useState<Perfil | null>(null)
  const [iniciando, setIniciando] = useState(true)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // 1) ¿Quién está conectado?
  // Supabase avisa "SIGNED_IN" también al volver a la pestaña o al renovar el token;
  // solo recargamos si de verdad cambió el usuario, para no perder lo que se estaba viendo.
  const usuarioActual = useRef<string | null | undefined>(undefined)
  const cargarPerfil = useCallback(async (userId: string | null) => {
    if (usuarioActual.current === userId) return
    usuarioActual.current = userId
    if (!userId) {
      setPerfil(null)
      setCat(VACIO)
      return
    }
    try {
      setPerfil(await obtenerPerfil(userId))
    } catch (e) {
      setError((e as Error).message)
    }
  }, [])

  useEffect(() => {
    if (!supabase) {
      let guardado: string | null = null
      try {
        guardado = localStorage.getItem(CLAVE_DEMO)
      } catch {
        guardado = null
      }
      cargarPerfil(guardado).finally(() => setIniciando(false))
      return
    }
    supabase.auth.getSession().then(({ data }) =>
      cargarPerfil(data.session?.user.id ?? null).finally(() => setIniciando(false)),
    )
    const { data } = supabase.auth.onAuthStateChange((evento, s) => {
      if (evento === 'SIGNED_IN' || evento === 'SIGNED_OUT') cargarPerfil(s?.user.id ?? null)
      // TOKEN_REFRESHED / INITIAL_SESSION no cambian de usuario: no se recarga nada
    })
    return () => data.subscription.unsubscribe()
  }, [cargarPerfil])

  // 2) Con un rol asignado, cargar lo que le toca ver (una sola vez por usuario/rol/área)
  const llaveCarga = perfil?.rol ? `${perfil.user_id}|${perfil.rol}|${perfil.etapa_id ?? ''}` : null
  useEffect(() => {
    if (!perfil?.rol) return
    setCargando(true)
    setError(null)
    cargarCatalogo()
      .then((c) => {
        if (modoDemo && perfil.rol === 'delegado') {
          // en demo se imita la seguridad de la base de datos: el delegado solo ve su área
          const sis = new Set(c.sistemas.filter((s) => s.etapa_id === perfil.etapa_id).map((s) => s.id))
          c = { ...c, activos: c.activos.filter((a) => sis.has(a.sistema_id)) }
        }
        setCat(c)
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setCargando(false))
  }, [llaveCarga])

  const ingresarDemo = useCallback(
    async (userId: string) => {
      try {
        localStorage.setItem(CLAVE_DEMO, userId)
      } catch {
        /* sin almacenamiento */
      }
      await cargarPerfil(userId)
    },
    [cargarPerfil],
  )

  const ingresar = useCallback(
    async (usuario: string, password: string) => {
      const idDemo = await ingresarCon(usuario, password)
      if (idDemo) await ingresarDemo(idDemo)
    },
    [ingresarDemo],
  )

  const registrar = useCallback(
    async (d: DatosRegistro) => {
      const idDemo = await registrarse(d)
      if (idDemo) await ingresarDemo(idDemo)
    },
    [ingresarDemo],
  )

  const salir = useCallback(async () => {
    if (supabase) await supabase.auth.signOut()
    usuarioActual.current = undefined
    try {
      localStorage.removeItem(CLAVE_DEMO)
    } catch {
      /* sin almacenamiento */
    }
    await cargarPerfil(null)
  }, [cargarPerfil])

  const actualizarLocal = useCallback((id: number, cambios: Partial<Activo>) => {
    setCat((c) => ({ ...c, activos: c.activos.map((a) => (a.id === id ? { ...a, ...cambios } : a)) }))
  }, [])

  const editarActivo = useCallback(async (id: number, cambios: Partial<Activo>) => {
    await actualizarActivo(id, cambios)
    actualizarLocal(id, cambios)
  }, [actualizarLocal])

  const valor = useMemo<Ctx>(() => {
    const porSap = new Map<number, Activo>()
    cat.activos.forEach((a) => a.sap != null && porSap.set(a.sap, a))
    const ordenar = (x: Activo, y: Activo) =>
      x.clasificacion === y.clasificacion ? x.descripcion.localeCompare(y.descripcion) : x.clasificacion === 'equipo' ? -1 : 1
    const esJefe = perfil?.rol === 'admin'
    const sistema = (id: number) => cat.sistemas.find((s) => s.id === id)
    const etapa = (id: number) => cat.etapas.find((e) => e.id === id)
    // Fase 1: solo las etapas habilitadas cuentan en el resto de la app; el flujograma muestra toda la planta
    const habilitadas = new Set(cat.etapas.filter((e) => e.estado === 'activo').map((e) => e.id))
    const sisHabilitados = new Set(cat.sistemas.filter((s) => habilitadas.has(s.etapa_id)).map((s) => s.id))
    return {
      ...cat,
      activos: cat.activos.filter((a) => sisHabilitados.has(a.sistema_id)),
      activosPlanta: cat.activos,
      iniciando,
      cargando,
      error,
      perfil,
      esJefe,
      miEtapa: perfil?.etapa_id ? etapa(perfil.etapa_id) : undefined,
      esTrabajador: perfil?.rol === 'trabajador',
      ingresar,
      ingresarDemo,
      registrar,
      salir,
      puedeVerEtapa: (e) => e.estado === 'activo' && (esJefe || (perfil?.rol === 'delegado' && e.id === perfil.etapa_id)),
      sistemasDe: (etapaId) => cat.sistemas.filter((s) => s.etapa_id === etapaId).sort((a, b) => a.orden - b.orden),
      activosDe: (sistemaId) => cat.activos.filter((a) => a.sistema_id === sistemaId).sort(ordenar),
      sistema,
      etapa,
      etapaDeActivo: (a) => {
        const s = sistema(a.sistema_id)
        return s ? etapa(s.etapa_id) : undefined
      },
      hijos: (a) => (a.sap == null ? [] : cat.activos.filter((h) => h.sap_padre === a.sap).sort(ordenar)),
      padre: (a) => (a.sap_padre == null ? undefined : porSap.get(a.sap_padre)),
      editarActivo,
      actualizarLocal,
    }
  }, [cat, iniciando, cargando, error, perfil, ingresar, ingresarDemo, registrar, salir, editarActivo, actualizarLocal])

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}
