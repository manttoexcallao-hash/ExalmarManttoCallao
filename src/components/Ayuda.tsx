import { useEffect } from 'react'
import Icono from './Icono'
import { useCatalogo } from '../lib/contexto'
import type { NombreIcono } from '../lib/util'

export default function Ayuda({ onCerrar }: { onCerrar: () => void }) {
  const { esJefe, esTrabajador } = useCatalogo()
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onCerrar])

  const pasos: [NombreIcono, string, string][] = esTrabajador
    ? [
        ['casa', 'Elige el área', 'Toca la foto del área donde está la máquina: Descarga o Recepción.'],
        ['engranaje', 'Toca la máquina', 'Búscala por su nombre o por su grupo (pozas, tolvas, desaguadores…).'],
        ['micro', 'Cuenta qué pasó', 'Marca lo que notaste o graba una nota de voz: no hace falta escribir.'],
        ['historial', 'Sigue tu reporte', 'En "Mis reportes" ves si ya lo están atendiendo o si ya se resolvió.'],
      ]
    : esJefe
    ? [
        ['barco', 'Mira la planta', 'En Inicio ves el estado de todo y en "Flujograma" cómo se conecta cada máquina.'],
        ['alerta', 'Atiende los reportes', 'En "Reportes" están los nuevos, los que se están atendiendo y los resueltos, con su nota de voz.'],
        ['historial', 'Revisa el histórico', 'En "Histórico" ves qué máquinas fallan más, cuánto tardan en arreglarse y puedes descargarlo para Excel.'],
        ['equipo', 'Organiza a tu equipo', 'En "Equipo" das el rol de encargado de área o de trabajador a cada persona.'],
      ]
    : [
        ['casa', 'Entra a tu área', 'En "Mi área" aparecen solo las máquinas que te tocan cuidar.'],
        ['alerta', 'Atiende los reportes', 'En "Reportes" toca "Lo atiendo" y, cuando quede listo, "Resolver" y cuenta qué se hizo.'],
        ['llave', 'Aprende a cuidarla', 'En cada máquina, la pestaña "Cómo cuidarla" dice qué revisar cada día y las fallas típicas.'],
        ['historial', 'Revisa el histórico', 'En "Histórico" ves todo lo que pasó en tu área y qué máquinas fallan más.'],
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
