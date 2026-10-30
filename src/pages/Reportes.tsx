import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Icono from '../components/Icono'
import { useCatalogo } from '../lib/contexto'
import { listarFallas } from '../lib/data'
import { fechaCorta, iconoFamilia, subtitulo, titulo } from '../lib/util'
import type { Falla } from '../lib/types'

export default function Reportes() {
  const { activos, etapaDeActivo, esJefe } = useCatalogo()
  const [fallas, setFallas] = useState<Falla[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [soloParadas, setSoloParadas] = useState(false)

  useEffect(() => {
    listarFallas().then(setFallas).catch((e: Error) => setError(e.message))
  }, [])

  const porId = useMemo(() => new Map(activos.map((a) => [a.id, a])), [activos])
  const lista = (fallas ?? []).filter((f) => porId.has(f.activo_id) && (!soloParadas || f.maquina_parada))
  const horas = lista.reduce((s, f) => s + (f.horas_parada ?? 0), 0)

  return (
    <>
      <h1>Problemas reportados</h1>
      <p className="muted">
        {esJefe ? 'Todo lo que reportaron los delegados, lo más nuevo primero.' : 'Lo que se reportó en tu área, lo más nuevo primero.'}
      </p>
      <div className="filtros">
        <label className="check"><input type="checkbox" checked={soloParadas} onChange={(e) => setSoloParadas(e.target.checked)} /> Solo los que pararon la máquina</label>
        <span className="muted">{lista.length} {lista.length === 1 ? 'reporte' : 'reportes'} · {horas} h de parada en total</span>
      </div>
      {error && <div className="alerta">{error}</div>}
      {fallas === null ? (
        <p className="vacio">Cargando…</p>
      ) : lista.length === 0 ? (
        <p className="vacio"><Icono nombre="check" tam={22} /> No hay problemas reportados. Cuando alguien reporte uno, aparecerá aquí.</p>
      ) : (
        <ul className="lista-reportes">
          {lista.map((f) => {
            const a = porId.get(f.activo_id)!
            return (
              <li key={f.id} className={f.maquina_parada ? 'parada' : ''}>
                <Link to={`/maquina/${a.id}`}>
                  <Icono nombre={iconoFamilia(a.familia)} tam={26} />
                  <span>
                    <b>{titulo(a)}</b>
                    <small>{[subtitulo(a), etapaDeActivo(a)?.nombre].filter(Boolean).join(' · ')}</small>
                  </span>
                </Link>
                <p>{f.sintoma}</p>
                <div className="pie">
                  {f.maquina_parada ? <span className="badge rojo">Se paró {f.horas_parada ? `${f.horas_parada} h` : ''}</span> : <span className="badge warn">Sigue trabajando</span>}
                  <span className="muted">{fechaCorta(f.fecha)} · {f.reportado_por ?? '—'}</span>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
