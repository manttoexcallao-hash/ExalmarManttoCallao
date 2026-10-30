import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Icono from '../components/Icono'
import Semaforo from '../components/Semaforo'
import { useCatalogo } from '../lib/contexto'
import { iconoFamilia, subtitulo, titulo } from '../lib/util'

export default function Buscar() {
  const { activos, sistema } = useCatalogo()
  const [params] = useSearchParams()
  const [q, setQ] = useState('')
  const [soloMal, setSoloMal] = useState(params.get('estado') === 'mal')

  const lista = useMemo(() => {
    const t = q.trim().toLowerCase()
    return activos.filter((a) => {
      if (soloMal && a.estado === 'operativo') return false
      if (!t) return true
      return [a.descripcion, a.marca, a.modelo, a.familia, a.sap, a.serie, a.placa].some((v) => v != null && String(v).toLowerCase().includes(t))
    })
  }, [activos, q, soloMal])

  return (
    <>
      <h1>Buscar una máquina</h1>
      <div className="filtros">
        <input
          type="search"
          aria-label="Buscar máquina"
          className="buscador"
          placeholder="Escribe un nombre, marca o código SAP. Ej.: poza, Sumitomo, 45040"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          autoFocus
        />
        <label className="check"><input type="checkbox" checked={soloMal} onChange={(e) => setSoloMal(e.target.checked)} /> Solo las que tienen problema</label>
      </div>
      <p className="muted">{lista.length} resultados</p>
      <ul className="resultados">
        {lista.slice(0, 200).map((a) => (
          <li key={a.id}>
            <Link to={`/maquina/${a.id}`}>
              <Icono nombre={iconoFamilia(a.familia)} tam={24} />
              <span>
                <b>{titulo(a)}</b>
                <small>{[subtitulo(a), sistema(a.sistema_id)?.nombre].filter(Boolean).join(' · ')}{a.sap ? ` · SAP ${a.sap}` : ''}</small>
              </span>
              <Semaforo estado={a.estado} compacto />
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
