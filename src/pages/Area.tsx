import { useEffect, useRef } from 'react'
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
  const detalleRef = useRef<HTMLElement>(null)
  const pidioScroll = useRef(false)

  useEffect(() => {
    // en celular el detalle queda debajo: llevar la vista hasta él al elegir una parte
    if (pidioScroll.current && window.matchMedia('(max-width: 900px)').matches) {
      detalleRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
    pidioScroll.current = false
  }, [busqueda])

  function elegir(cod: string) {
    pidioScroll.current = true
    setBusqueda({ parte: cod }, { replace: true })
  }

  if (!etapa) return <p className="vacio">Área no encontrada.</p>
  if (!puedeVerEtapa(etapa)) return <Navigate to="/" replace />

  const sistemas = sistemasDe(etapa.id)
  // si no se eligió ninguna, se abre la primera para que siempre se vea algo a la derecha
  const sel = sistemas.find((s) => s.codigo === busqueda.get('parte')) ?? sistemas[0]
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

      <div className="area-split">
        <nav className="lista-partes" aria-label="Partes del área">
          <h2 className="seccion"><span className="paso-num">1</span> Elige una parte</h2>
          <ol>
            {sistemas.map((s, i) => {
              const n = activosDe(s.id)
              const malas = n.filter((a) => a.estado !== 'operativo').length
              const activa = sel?.id === s.id
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    className={`parte-btn ${activa ? 'sel' : ''}`}
                    onClick={() => elegir(s.codigo)}
                    aria-current={activa ? 'true' : undefined}
                  >
                    <span className="parada-num">{i + 1}</span>
                    <span className="parte-btn-txt">
                      <b>{s.nombre}</b>
                      <small>{n.length} piezas{malas > 0 ? ` · ${malas} con problema` : ''}</small>
                    </span>
                    {malas > 0 && <i className="punto-rojo" aria-hidden="true" />}
                    <Icono nombre="flecha" tam={18} className="parte-flecha" />
                  </button>
                </li>
              )
            })}
          </ol>
        </nav>

        {sel && (
          <section className="detalle" ref={detalleRef} aria-live="polite">
            <header className="detalle-cab">
              <span className="detalle-paso"><span className="paso-num">2</span> Abriste:</span>
              <h2>{sel.nombre}</h2>
              <p>{sel.explicacion}</p>
              <div className="conteo">
                <span className="semaforo-mini operativo"><i />{lista.filter((a) => a.estado === 'operativo').length} bien</span>
                <span className="semaforo-mini observado"><i />{lista.filter((a) => a.estado === 'observado').length} revisar</span>
                <span className="semaforo-mini fuera_de_servicio"><i />{lista.filter((a) => a.estado === 'fuera_de_servicio').length} paradas</span>
              </div>
            </header>
            <p className="detalle-ayuda">Toca una máquina para ver su ficha completa:</p>
            <ul className="filas-maquina">
              {equipos.map((e) => <FilaMaquina key={e.id} a={e} partes={hijos(e).length} />)}
              {sueltos.map((e) => <FilaMaquina key={e.id} a={e} partes={0} />)}
            </ul>
            {lista.length === 0 && <p className="vacio">Esta parte todavía no tiene máquinas registradas.</p>}
          </section>
        )}
      </div>
    </>
  )
}

function FilaMaquina({ a, partes }: { a: Activo; partes: number }) {
  const uso = paraQueSirve(a.descripcion)
  return (
    <li>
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
      <Icono nombre="flecha" tam={18} className="maquina-flecha" />
    </Link>
    </li>
  )
}
