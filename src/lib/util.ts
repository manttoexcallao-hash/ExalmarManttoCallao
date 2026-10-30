import type { Activo } from './types'

export function listaPendientes(a: Activo): string[] {
  return a.pendientes ? a.pendientes.split(';').map((p) => p.trim()).filter(Boolean) : []
}

export function nombreCorto(desc: string) {
  return desc.split(' / ')[0]
}
