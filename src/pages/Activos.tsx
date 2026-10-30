import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useCatalogo } from '../lib/contexto'
import { listaPendientes } from '../lib/util'

export default function Activos() {
  const { activos, sistemas, sistema, etapas } = useCatalogo()
  const [q, setQ] = useState('')
  const [sis, setSis] = useState('')
  const [clase, setClase] = useState('')
  const [soloPend, setSoloPend] = useState(false)

  const filtrados = useMemo(() => {
    const t = q.trim().toLowerCase()
    return activos.filter((a) => {
      if (sis && String(a.sistema_id) !== sis) return false
      if (clase && a.clasificacion !== clase) return false
      if (soloPend && !a.pendientes) return false
      if (!t) return true
      return [a.descripcion, a.marca, a.modelo, a.familia, a.sap, a.serie, a.placa]
        .some((v) => v != null && String(v).toLowerCase().includes(t))
    })
  }, [activos, q, sis, clase, soloPend])

  return (
    <>
      <h1>Activos</h1>
      <div className="filtros">
        <input type="search" aria-label="Buscar activos" placeholder="Buscar por descripción, marca, modelo, N° SAP, serie…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select aria-label="Filtrar por sistema" value={sis} onChange={(e) => setSis(e.target.value)}>
          <option value="">Todos los sistemas</option>
          {etapas.filter((e) => sistemas.some((s) => s.etapa_id === e.id)).map((e) => (
            <optgroup key={e.id} label={e.nombre}>
              {sistemas.filter((s) => s.etapa_id === e.id).map((s) => <option key={s.id} value={s.id}>{s.codigo} · {s.nombre}</option>)}
            </optgroup>
          ))}
        </select>
        <select aria-label="Filtrar por tipo de activo" value={clase} onChange={(e) => setClase(e.target.value)}>
          <option value="">Equipos e ítems</option>
          <option value="equipo">Solo equipos</option>
          <option value="item">Solo ítems mantenibles</option>
        </select>
        <label className="check"><input type="checkbox" checked={soloPend} onChange={(e) => setSoloPend(e.target.checked)} /> Solo con pendientes</label>
      </div>
      <p className="muted">{filtrados.length} de {activos.length} activos</p>
      <div className="tabla-scroll">
        <table>
          <thead>
            <tr><th>Descripción</th><th>Tipo</th><th>Sistema</th><th>SAP</th><th>Marca</th><th>Modelo</th><th>Dato técnico</th><th>Pendientes</th></tr>
          </thead>
          <tbody>
            {filtrados.map((a) => (
              <tr key={a.id}>
                <td><Link to={`/activo/${a.id}`}>{a.descripcion}</Link></td>
                <td>{a.clasificacion === 'equipo' ? 'Equipo' : 'Ítem'}<br /><small className="muted">{a.familia}</small></td>
                <td>{sistema(a.sistema_id)?.codigo}</td>
                <td>{a.sap ?? <i className="falta">—</i>}</td>
                <td>{a.marca ?? <i className="falta">—</i>}</td>
                <td>{a.modelo ?? '—'}</td>
                <td>{a.dato_tecnico ?? '—'}</td>
                <td>{listaPendientes(a).length || ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
