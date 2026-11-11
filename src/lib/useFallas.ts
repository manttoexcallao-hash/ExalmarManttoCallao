import { useCallback, useEffect, useState } from 'react'
import { useCatalogo } from './contexto'
import { actualizarFalla, listarFallas, semaforoDe, type CambioFalla } from './data'
import type { Falla } from './types'

/**
 * Reportes visibles para el usuario (la base de datos ya filtra por rol y área).
 * Se refrescan solos cada cierto tiempo para ver los nuevos sin recargar la página.
 */
export function useFallas(opciones: { activoId?: number; refrescarCada?: number } = {}) {
  const { perfil, actualizarLocal } = useCatalogo()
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
      const estado = await semaforoDe(f.activo_id).catch(() => null)
      if (estado) actualizarLocal(f.activo_id, { estado })
    },
    [perfil, actualizarLocal],
  )

  const agregar = useCallback((f: Falla) => setFallas((xs) => [f, ...(xs ?? [])]), [])

  return { fallas, error, cambiar, agregar, recargar: cargar }
}
