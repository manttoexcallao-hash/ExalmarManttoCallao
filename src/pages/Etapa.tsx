import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useCatalogo } from '../lib/contexto'
import { listaPendientes, nombreCorto } from '../lib/util'
import type { Activo } from '../lib/types'

export default function EtapaPage() {
  const { codigo } = useParams()
  const [params, setParams] = useSearchParams()
  const { etapas, sistemasDe, activosDe, hijos } = useCatalogo()
  const etapa = etapas.find((e) => e.codigo === codigo)
  if (!etapa) return <p className="vacio">Etapa no encontrada. <Link to="/">Volver</Link></p>

  const sistemas = sistemasDe(etapa.id)
  const sel = sistemas.find((s) => s.codigo === params.get('s')) ?? sistemas[0]
  const lista = sel ? activosDe(sel.id) : []
  const equipos = lista.filter((a) => a.clasificacion === 'equipo')
  const sueltos = lista.filter((a) => a.clasificacion === 'item' && !equipos.some((e) => e.sap != null && e.sap === a.sap_padre))

  return (
    <>
      <nav className="migas"><Link to="/">Proceso</Link> / <span>{etapa.nombre}</span></nav>
      <section className="cabecera">
        <h1>{etapa.nombre}</h1>
        <p>{etapa.descripcion}</p>
        <div className="io grande">
          <span><em>Entra</em>{etapa.entrada}</span>
          <span><em>Sale</em>{etapa.salida}</span>
        </div>
      </section>

      {sistemas.length === 0 ? (
        <p className="vacio">Esta etapa todavía no tiene sistemas cargados.</p>
      ) : (
        <>
          <h2 className="subt">Sistemas en orden de proceso</h2>
          <ol className="flujo-sistemas">
            {sistemas.map((s) => {
              const n = activosDe(s.id)
              const pend = n.filter((a) => listaPendientes(a).length).length
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    className={`nodo ${sel?.id === s.id ? 'sel' : ''}`}
                    onClick={() => setParams({ s: s.codigo }, { replace: true })}
                  >
                    <span className="cod">{s.codigo}</span>
                    <b>{s.nombre}</b>
                    <small>{n.length} activos{pend ? ` · ${pend} por verificar` : ''}</small>
                  </button>
                </li>
              )
            })}
          </ol>

          {sel && (
            <section className="panel">
              <header>
                <h2>{sel.codigo} · {sel.nombre}</h2>
                {sel.descripcion && <p>{sel.descripcion}</p>}
              </header>
              {equipos.length === 0 && sueltos.length === 0 && <p className="vacio">Sin activos.</p>}
              <div className="grid-equipos">
                {equipos.map((e) => (
                  <TarjetaEquipo key={e.id} a={e} items={hijos(e)} />
                ))}
              </div>
              {sueltos.length > 0 && (
                <>
                  <h3 className="subt">Ítems mantenibles sin equipo padre asignado <span className="badge warn">{sueltos.length}</span></h3>
                  <ul className="lista-simple">
                    {sueltos.map((a) => (
                      <li key={a.id}><Link to={`/activo/${a.id}`}>{a.descripcion}</Link> <span className="muted">{a.familia}</span></li>
                    ))}
                  </ul>
                </>
              )}
            </section>
          )}
        </>
      )}
    </>
  )
}

function TarjetaEquipo({ a, items }: { a: Activo; items: Activo[] }) {
  const pend = listaPendientes(a)
  return (
    <article className="tarjeta">
      <Link to={`/activo/${a.id}`} className="tarjeta-link">
        <div className="tarjeta-top">
          <span className="familia">{a.familia}</span>
          {a.linea && <span className="chip">Línea {a.linea}</span>}
        </div>
        <h4>{nombreCorto(a.descripcion)}</h4>
        <p className="muted">{a.descripcion.split(' / ').slice(1).join(' · ')}</p>
        <dl>
          <div><dt>SAP</dt><dd>{a.sap ?? <i className="falta">—</i>}</dd></div>
          <div><dt>Marca</dt><dd>{a.marca ?? <i className="falta">—</i>}</dd></div>
          <div><dt>Dato</dt><dd>{a.dato_tecnico ?? <i className="falta">—</i>}</dd></div>
        </dl>
      </Link>
      {items.length > 0 && (
        <ul className="items">
          {items.map((i) => (
            <li key={i.id}><Link to={`/activo/${i.id}`}>└ {i.familia}: {i.marca ?? 's/marca'} {i.modelo ?? ''}</Link></li>
          ))}
        </ul>
      )}
      {pend.length > 0 && <span className="badge warn">{pend.length} dato(s) por verificar</span>}
    </article>
  )
}
