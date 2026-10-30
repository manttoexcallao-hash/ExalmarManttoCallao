import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import Icono from '../components/Icono'
import Semaforo from '../components/Semaforo'
import { useCatalogo } from '../lib/contexto'
import { ICONO_ETAPA, iconoFamilia, paraQueSirve, subtitulo, titulo } from '../lib/util'
import type { Activo } from '../lib/types'

export default function Area({ codigo: codigoProp }: { codigo?: string }) {
  const params = useParams()
  const codigo = codigoProp ?? params.codigo
  const [busqueda, setBusqueda] = useSearchParams()
  const { etapas, esJefe, puedeVerEtapa, sistemasDe, activosDe, hijos, perfil } = useCatalogo()
  const etapa = etapas.find((e) => e.codigo === codigo)

  if (!etapa) return <p className="vacio">Área no encontrada.</p>
  if (!puedeVerEtapa(etapa)) return <Navigate to="/" replace />

  const sistemas = sistemasDe(etapa.id)
  const sel = sistemas.find((s) => s.codigo === busqueda.get('parte'))
  const lista = sel ? activosDe(sel.id) : []
  const equipos = lista.filter((a) => a.clasificacion === 'equipo')
  const sueltos = lista.filter((a) => a.clasificacion === 'item' && !equipos.some((e) => e.sap != null && e.sap === a.sap_padre))

  return (
    <>
      {esJefe && <nav className="migas"><Link to="/">Inicio</Link> › <span>{etapa.nombre}</span></nav>}
      <section className="area-cab">
        <span className="area-icono"><Icono nombre={ICONO_ETAPA[etapa.codigo] ?? 'pieza'} tam={40} /></span>
        <div>
          {!esJefe && <p className="muted">Hola, {perfil?.nombre}. Esta es tu área:</p>}
          <h1>{etapa.nombre}</h1>
          <p className="grande-txt">{etapa.explicacion}</p>
          <div className="entra-sale">
            <span><em>Entra</em>{etapa.entrada}</span>
            <Icono nombre="flecha" tam={22} />
            <span><em>Sale</em>{etapa.salida}</span>
          </div>
        </div>
      </section>

      <h2 className="seccion"><span className="paso-num">1</span> Elige una parte del área</h2>
      <ol className="camino">
        {sistemas.map((s, i) => {
          const n = activosDe(s.id)
          const malas = n.filter((a) => a.estado !== 'operativo').length
          return (
            <li key={s.id}>
              <button
                type="button"
                className={`parada ${sel?.id === s.id ? 'sel' : ''}`}
                onClick={() => setBusqueda({ parte: s.codigo }, { replace: true })}
                aria-pressed={sel?.id === s.id}
              >
                <span className="parada-num">{i + 1}</span>
                <b>{s.nombre}</b>
                <small>{s.explicacion}</small>
                <span className="parada-pie">
                  {n.length} piezas
                  {malas > 0 && <span className="badge rojo">{malas} con problema</span>}
                </span>
              </button>
            </li>
          )
        })}
      </ol>

      {sel ? (
        <section className="panel" id="maquinas">
          <h2 className="seccion"><span className="paso-num">2</span> Toca una máquina de «{sel.nombre}»</h2>
          <div className="grid-maquinas">
            {equipos.map((e) => <TarjetaMaquina key={e.id} a={e} partes={hijos(e).length} />)}
            {sueltos.map((e) => <TarjetaMaquina key={e.id} a={e} partes={0} />)}
          </div>
          {lista.length === 0 && <p className="vacio">Esta parte todavía no tiene máquinas registradas.</p>}
        </section>
      ) : (
        <div className="pista">
          <Icono nombre="flecha" tam={22} /> Empieza tocando una de las partes de arriba.
        </div>
      )}
    </>
  )
}

function TarjetaMaquina({ a, partes }: { a: Activo; partes: number }) {
  const uso = paraQueSirve(a.descripcion)
  return (
    <Link to={`/maquina/${a.id}`} className={`maquina estado-${a.estado}`}>
      <span className="maquina-icono"><Icono nombre={iconoFamilia(a.familia)} tam={30} /></span>
      <span className="maquina-txt">
        <b>{titulo(a)}</b>
        <small>{[subtitulo(a), uso].filter(Boolean).join(' · ') || a.familia}</small>
        <span className="maquina-pie">
          {a.linea && <span className="chip">Línea {a.linea}</span>}
          {partes > 0 && <span className="chip">{partes} {partes === 1 ? 'parte' : 'partes'}</span>}
        </span>
      </span>
      <Semaforo estado={a.estado} compacto />
    </Link>
  )
}
