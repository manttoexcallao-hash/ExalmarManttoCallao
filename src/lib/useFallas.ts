import { useCallback, useEffect, useState } from 'react'
import { useCatalogo } from './contexto'
import { actualizarFalla, listarFallas, modoDemo, semaforoDe, type CambioFalla } from './data'
import type { Activo, Etapa, Falla } from './types'

/**
 * Reportes visibles para el usuario (la base de datos ya filtra por rol y área).
 * Se refrescan solos cada cierto tiempo para ver los nuevos sin recargar la página.
 */
export function useFallas(opciones: { activoId?: number; refrescarCada?: number } = {}) {
  const { perfil, actualizarLocal, etapas, activosPlanta, etapaDeActivo, esJefe } = useCatalogo()
  const [fallas, setFallas] = useState<Falla[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const { activoId, refrescarCada } = opciones

  const cargar = useCallback(() => {
    listarFallas(activoId)
      .then((fs) => {
        setFallas(fs)
        setError(null)
      })
      .catch((e: Error) => setError(e.message))
  }, [activoId])

  useEffect(() => {
    cargar()
    if (!refrescarCada) return
    const t = setInterval(() => document.visibilityState === 'visible' && cargar(), refrescarCada)
    return () => clearInterval(t)
  }, [cargar, refrescarCada])

  const cambiar = useCallback(
    async (f: Falla, c: CambioFalla) => {
      const n = await actualizarFalla(f, c, perfil)
      setFallas((xs) => xs?.map((x) => (x.id === n.id ? n : x)) ?? null)
      if (f.activo_id == null) return
      const estado = await semaforoDe(f.activo_id).catch(() => null)
      if (estado) actualizarLocal(f.activo_id, { estado })
    },
    [perfil, actualizarLocal],
  )

  const agregar = useCallback((f: Falla) => setFallas((xs) => [f, ...(xs ?? [])]), [])

  /** Máquina del reporte (si se indicó) y su área. */
  const porId = new Map(activosPlanta.map((a) => [a.id, a]))
  const activoDe = (f: Falla): Activo | undefined => (f.activo_id == null ? undefined : porId.get(f.activo_id))
  const etapaDe = (f: Falla): Etapa | undefined => {
    const a = activoDe(f)
    return etapas.find((e) => e.id === f.etapa_id) ?? (a ? etapaDeActivo(a) : undefined)
  }
  // En Supabase la base de datos ya filtra; en la demo se imita: jefe todo, encargado su área, trabajador lo suyo.
  const visibles = (fallas ?? []).filter((f) => {
    if (!modoDemo) return true
    if (esJefe) return true
    if (perfil?.rol === 'delegado') return etapaDe(f)?.id === perfil.etapa_id
    return f.created_by === perfil?.user_id
  })

  return { fallas: fallas === null ? null : visibles, error, cambiar, agregar, recargar: cargar, activoDe, etapaDe }
}
