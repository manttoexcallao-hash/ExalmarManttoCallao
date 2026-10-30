import { Link } from 'react-router-dom'
import { useCatalogo } from '../lib/contexto'
import { listaPendientes } from '../lib/util'

export default function Proceso() {
  const { etapas, sistemasDe, activos, sistemas } = useCatalogo()
  const etapasOrd = [...etapas].sort((a, b) => a.orden - b.orden)
  const equipos = activos.filter((a) => a.clasificacion === 'equipo').length
  const conPend = activos.filter((a) => listaPendientes(a).length > 0).length

  return (
    <>
      <section className="hero">
        <div>
          <h1>Flujo de la planta de harina y aceite</h1>
          <p>
            Selecciona una etapa para ver sus sistemas, equipos e ítems mantenibles. En la Fase 1 están digitalizadas
            <strong> Descarga</strong> y <strong>Recepción</strong>; el resto aparece como “en desarrollo”.
          </p>
        </div>
        <div className="kpis">
          <div className="kpi"><b>{activos.length}</b><span>activos registrados</span></div>
          <div className="kpi"><b>{equipos}</b><span>equipos</span></div>
          <div className="kpi"><b>{sistemas.length}</b><span>sistemas</span></div>
          <div className="kpi alerta-kpi"><b>{conPend}</b><span>con datos por verificar</span></div>
        </div>
      </section>

      <ol className="flujo">
        {etapasOrd.map((e) => {
          const activa = e.estado === 'activo'
          const nSis = sistemasDe(e.id).length
          const contenido = (
            <>
              <span className="paso">{String(e.orden).padStart(2, '0')}</span>
              <h3>{e.nombre}</h3>
              <p>{e.descripcion}</p>
              <div className="io">
                <span><em>Entra</em>{e.entrada}</span>
                <span><em>Sale</em>{e.salida}</span>
              </div>
              <span className={`badge ${activa ? 'ok' : 'dev'}`}>
                {activa ? `${nSis} sistemas · ver detalle` : 'En desarrollo'}
              </span>
            </>
          )
          return (
            <li key={e.id} className={`etapa ${activa ? 'activa' : 'inactiva'}`}>
              {activa ? <Link to={`/etapa/${e.codigo}`}>{contenido}</Link> : <div>{contenido}</div>}
            </li>
          )
        })}
      </ol>
    </>
  )
}
