import { Link } from 'react-router-dom'
import { useCatalogo } from '../lib/contexto'
import { listaPendientes } from '../lib/util'

export default function Pendientes() {
  const { activos, sistemas, etapa } = useCatalogo()
  const grupos = sistemas
    .map((s) => ({ s, lista: activos.filter((a) => a.sistema_id === s.id && a.pendientes) }))
    .filter((g) => g.lista.length)
  const total = grupos.reduce((n, g) => n + g.lista.length, 0)

  return (
    <>
      <div className="titulo-accion">
        <div>
          <h1>Pendientes para verificar en campo</h1>
          <p className="muted">{total} activos con datos incompletos. Imprime esta lista para la visita a planta con el Ing. Caro.</p>
        </div>
        <button type="button" className="btn no-print" onClick={() => window.print()}>Imprimir checklist</button>
      </div>
      {grupos.map(({ s, lista }) => (
        <section key={s.id} className="panel">
          <h2>{etapa(s.etapa_id)?.nombre} · {s.codigo} {s.nombre} <span className="badge warn">{lista.length}</span></h2>
          <table className="checklist">
            <thead><tr><th>Activo</th><th>SAP</th><th>Qué falta</th><th className="print-only">Dato verificado</th></tr></thead>
            <tbody>
              {lista.map((a) => (
                <tr key={a.id}>
                  <td><Link to={`/activo/${a.id}`}>{a.descripcion}</Link></td>
                  <td>{a.sap ?? '—'}</td>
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
