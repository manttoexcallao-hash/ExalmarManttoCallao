import { Link } from 'react-router-dom'
import { useCatalogo } from '../lib/contexto'
import { listaPendientes, subtitulo, titulo } from '../lib/util'

export default function Pendientes() {
  const { activos, sistemas, etapa, esJefe } = useCatalogo()
  const grupos = sistemas
    .map((s) => ({ s, lista: activos.filter((a) => a.sistema_id === s.id && a.pendientes) }))
    .filter((g) => g.lista.length)
  const total = grupos.reduce((n, g) => n + g.lista.length, 0)
  const completos = activos.length - activos.filter((a) => a.pendientes).length
  const pct = activos.length ? Math.round((completos / activos.length) * 100) : 0

  return (
    <>
      <div className="titulo-accion">
        <div>
          <h1>Datos por completar</h1>
          <p className="muted">Fichas a las que les falta información. Imprime la lista y complétala en la próxima visita a planta.</p>
        </div>
        <button type="button" className="btn no-print" onClick={() => window.print()}>Imprimir lista</button>
      </div>

      <div className="barra-progreso" aria-label={`${pct}% de fichas completas`}>
        <span style={{ width: `${pct}%` }} />
        <b>{pct}% de las fichas {esJefe ? 'de la planta' : 'de tu área'} están completas · faltan {total}</b>
      </div>

      {grupos.map(({ s, lista }) => (
        <section key={s.id} className="panel">
          <h2>{s.nombre} <span className="muted">· {etapa(s.etapa_id)?.nombre}</span> <span className="badge warn">{lista.length}</span></h2>
          <table className="checklist">
            <thead><tr><th>Máquina o pieza</th><th>Qué falta</th><th className="print-only">Dato encontrado</th></tr></thead>
            <tbody>
              {lista.map((a) => (
                <tr key={a.id}>
                  <td><Link to={`/maquina/${a.id}`}>{titulo(a)}</Link><br /><small className="muted">{subtitulo(a) ?? a.familia}{a.sap ? ` · SAP ${a.sap}` : ''}</small></td>
                  <td>{listaPendientes(a).map((p) => <span key={p} className="chip warn">{p}</span>)}</td>
                  <td className="print-only linea-escribir" />
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </>
  )
}
