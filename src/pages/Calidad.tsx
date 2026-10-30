import { Link } from 'react-router-dom'
import { useCatalogo } from '../lib/contexto'
import { listaPendientes } from '../lib/util'

export default function Calidad() {
  const { activos, sistemas, etapa } = useCatalogo()
  const total = activos.length || 1
  const conteo = new Map<string, number>()
  activos.forEach((a) => listaPendientes(a).forEach((p) => conteo.set(p, (conteo.get(p) ?? 0) + 1)))
  const tipos = [...conteo.entries()].sort((a, b) => b[1] - a[1])
  const completos = activos.filter((a) => !a.pendientes).length
  const pct = Math.round((completos / total) * 100)

  const porSistema = sistemas
    .map((s) => {
      const lista = activos.filter((a) => a.sistema_id === s.id)
      const pend = lista.filter((a) => a.pendientes).length
      return { s, total: lista.length, pend, ok: lista.length - pend }
    })
    .sort((a, b) => b.pend / (b.total || 1) - a.pend / (a.total || 1))
  const max = Math.max(1, ...porSistema.map((x) => x.total))

  return (
    <>
      <h1>Calidad de los datos del inventario</h1>
      <p className="muted">Qué tan completa está la información de cada activo antes de usarla para planificar mantenimiento.</p>

      <div className="kpis fila-kpis">
        <div className="kpi"><b>{pct}%</b><span>activos con ficha completa</span></div>
        <div className="kpi"><b>{activos.filter((a) => a.clasificacion === 'equipo' && a.sap == null).length}</b><span>equipos sin N° SAP</span></div>
        <div className="kpi"><b>{activos.filter((a) => a.clasificacion === 'item' && a.sap_padre == null).length}</b><span>ítems sin equipo padre</span></div>
        <div className="kpi"><b>{activos.filter((a) => !a.marca).length}</b><span>activos sin marca</span></div>
      </div>

      <div className="dos-col">
        <section className="panel">
          <h2>Activos por sistema</h2>
          <div className="leyenda"><span className="sw ok" />Completos <span className="sw warn" />Con pendientes</div>
          <ul className="barras">
            {porSistema.map(({ s, total: t, pend, ok }) => (
              <li key={s.id}>
                <span className="lbl" title={s.nombre}>{s.codigo} <small>{etapa(s.etapa_id)?.codigo}</small></span>
                <span className="barra" style={{ width: `${(t / max) * 100}%` }}>
                  {ok > 0 && <span className="ok" style={{ flex: ok }} title={`${ok} completos`} />}
                  {pend > 0 && <span className="warn" style={{ flex: pend }} title={`${pend} con pendientes`} />}
                </span>
                <span className="num">{pend}/{t}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="panel">
          <h2>Tipos de dato faltante</h2>
          <ul className="barras">
            {tipos.map(([t, n]) => (
              <li key={t}>
                <span className="lbl ancho">{t}</span>
                <span className="barra" style={{ width: `${(n / (tipos[0]?.[1] || 1)) * 100}%` }}><span className="warn" style={{ flex: 1 }} /></span>
                <span className="num">{n}</span>
              </li>
            ))}
          </ul>
          <p><Link className="btn" to="/pendientes">Ver checklist para campo →</Link></p>
        </section>
      </div>
    </>
  )
}
