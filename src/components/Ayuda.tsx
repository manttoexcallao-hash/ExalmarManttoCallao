import { useEffect } from 'react'
import Icono from './Icono'
import { useCatalogo } from '../lib/contexto'
import type { NombreIcono } from '../lib/util'

export default function Ayuda({ onCerrar }: { onCerrar: () => void }) {
  const { esJefe } = useCatalogo()
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onCerrar])

  const pasos: [NombreIcono, string, string][] = esJefe
    ? [
        ['barco', 'Elige un área', 'En Inicio sigue el camino de la anchoveta y toca un área (por ahora Descarga o Recepción).'],
        ['engranaje', 'Toca una máquina', 'Verás si funciona bien (verde), si hay que vigilarla (amarillo) o si está malograda (rojo).'],
        ['alerta', 'Revisa los problemas', 'En "Problemas" ves todo lo que reportaron los delegados, con fecha y quién lo hizo.'],
        ['equipo', 'Asigna a tu equipo', 'En "Equipo" das el rol de delegado a cada persona y le eliges su área.'],
      ]
    : [
        ['casa', 'Entra a tu área', 'En "Mi área" aparecen solo las máquinas que te tocan cuidar.'],
        ['engranaje', 'Toca una máquina', 'Verás qué hace, de qué partes está hecha y si funciona bien.'],
        ['alerta', '¿Algo anda mal? Repórtalo', 'Pulsa "Reportar un problema" y responde 3 preguntas. El jefe lo verá al instante.'],
        ['lista', 'Ayuda a completar datos', 'En "Por completar" están los datos que faltan revisar en campo.'],
      ]

  return (
    <div className="modal-fondo" role="presentation" onClick={onCerrar}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="ayuda-titulo" onClick={(e) => e.stopPropagation()}>
        <h2 id="ayuda-titulo">¿Cómo se usa?</h2>
        <ol className="pasos-ayuda">
          {pasos.map(([ic, t, d], i) => (
            <li key={t}>
              <span className="num">{i + 1}</span>
              <Icono nombre={ic} tam={28} />
              <span><b>{t}</b>{d}</span>
            </li>
          ))}
        </ol>
        <button type="button" className="btn grande" onClick={onCerrar}>Entendido</button>
      </div>
    </div>
  )
}
