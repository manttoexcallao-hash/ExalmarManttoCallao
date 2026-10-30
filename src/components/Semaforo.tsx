import type { EstadoActivo } from '../lib/types'
import { ESTADOS } from '../lib/util'

const ORDEN: EstadoActivo[] = ['operativo', 'observado', 'fuera_de_servicio']

export default function Semaforo({
  estado,
  compacto,
  onCambiar,
}: {
  estado: EstadoActivo
  compacto?: boolean
  onCambiar?: (e: EstadoActivo) => void
}) {
  if (compacto) {
    return (
      <span className={`semaforo-mini ${estado}`} title={ESTADOS[estado].ayuda}>
        <i />
        {ESTADOS[estado].corto}
      </span>
    )
  }
  return (
    <div className="semaforo" role="radiogroup" aria-label="Estado de la máquina">
      {ORDEN.map((e) => (
        <button
          key={e}
          type="button"
          role="radio"
          aria-checked={estado === e}
          className={`luz ${e} ${estado === e ? 'activa' : ''}`}
          disabled={!onCambiar}
          onClick={() => onCambiar?.(e)}
          title={ESTADOS[e].ayuda}
        >
          <i />
          <span>{ESTADOS[e].texto}</span>
        </button>
      ))}
    </div>
  )
}
