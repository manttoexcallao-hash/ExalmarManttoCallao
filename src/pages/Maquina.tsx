import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Icono from '../components/Icono'
import Semaforo from '../components/Semaforo'
import Reportar from '../components/Reportar'
import { useCatalogo } from '../lib/contexto'
import { listarFallas } from '../lib/data'
import { fechaCorta, iconoFamilia, listaPendientes, paraQueSirve, subtitulo, titulo } from '../lib/util'
import type { Activo, EstadoActivo, Falla } from '../lib/types'

type Pestana = 'partes' | 'historial' | 'datos'

export default function Maquina() {
  const { id } = useParams()
  const { activos, sistema, etapaDeActivo, hijos, padre, editarActivo, esJefe } = useCatalogo()
  const a = activos.find((x) => x.id === Number(id))
  const [fallas, setFallas] = useState<Falla[]>([])
  const [reportando, setReportando] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)
  const [pestana, setPestana] = useState<Pestana>('partes')

  useEffect(() => {
    if (!a) return
    listarFallas(a.id).then(setFallas).catch((e: Error) => setAviso(e.message))
    setPestana(hijos(a).length ? 'partes' : 'historial')
  }, [a?.id])

  if (!a) return <p className="vacio">No encontramos esa máquina o no pertenece a tu área. <Link to="/">Volver</Link></p>

  const sis = sistema(a.sistema_id)
  const et = etapaDeActivo(a)
  const partes = hijos(a)
  const pa = padre(a)
  const pend = listaPendientes(a)
  const uso = paraQueSirve(a.descripcion)

  async function cambiarEstado(e: EstadoActivo) {
    try {
      await editarActivo(a!.id, { estado: e })
    } catch (er) {
      setAviso((er as Error).message)
    }
  }

  return (
    <>
      <nav className="migas">
        {esJefe && <><Link to="/">Inicio</Link> › </>}
        {et && <Link to={esJefe ? `/area/${et.codigo}` : '/'}>{et.nombre}</Link>} ›{' '}
        {sis && et && <Link to={`${esJefe ? `/area/${et.codigo}` : '/'}?parte=${sis.codigo}`}>{sis.nombre}</Link>} ›{' '}
        <span>{titulo(a)}</span>
      </nav>

      <section className={`ficha-cab estado-${a.estado}`}>
        <span className="ficha-icono"><Icono nombre={iconoFamilia(a.familia)} tam={44} /></span>
        <div className="ficha-titulo">
          <span className="familia">{a.clasificacion === 'equipo' ? 'Máquina' : 'Pieza'} · {a.familia}</span>
          <h1>{titulo(a)}{subtitulo(a) ? <small className="sub-h1"> · {subtitulo(a)}</small> : null}</h1>
          <p className="grande-txt">{uso ?? sis?.explicacion}</p>
          {pa && (
            <p className="muted">Es parte de: <Link to={`/maquina/${pa.id}`}>{titulo(pa)}{subtitulo(pa) ? ` · ${subtitulo(pa)}` : ''}</Link></p>
          )}
        </div>
      </section>

      {aviso && <div className="alerta">{aviso}</div>}

      <section className="panel estado-panel">
        <div>
          <h2>¿Cómo está ahora?</h2>
          <p className="muted">Toca el color que corresponda si cambió.</p>
        </div>
        <Semaforo estado={a.estado} onCambiar={cambiarEstado} />
        <button type="button" className="btn grande peligro" onClick={() => setReportando(true)}>
          <Icono nombre="alerta" tam={22} /> Reportar un problema
        </button>
      </section>

      <div className="pestanas" role="tablist">
        {partes.length > 0 && <Tab id="partes" actual={pestana} set={setPestana}>Sus partes ({partes.length})</Tab>}
        <Tab id="historial" actual={pestana} set={setPestana}>Historial ({fallas.length})</Tab>
        <Tab id="datos" actual={pestana} set={setPestana}>Datos técnicos{pend.length ? ` · faltan ${pend.length}` : ''}</Tab>
      </div>

      <section className="panel" role="tabpanel">
        {pestana === 'partes' && (
          <div className="grid-partes">
            {partes.map((p) => (
              <Link key={p.id} to={`/maquina/${p.id}`} className="parte">
                <Icono nombre={iconoFamilia(p.familia)} tam={26} />
                <span><b>{p.familia}</b><small>{[p.marca, p.dato_tecnico].filter(Boolean).join(' · ') || 'Sin datos'}</small></span>
              </Link>
            ))}
          </div>
        )}
        {pestana === 'historial' &&
          (fallas.length === 0 ? (
            <p className="vacio"><Icono nombre="check" tam={22} /> Nadie ha reportado problemas en esta máquina.</p>
          ) : (
            <ol className="historial">
              {fallas.map((f) => (
                <li key={f.id} className={f.maquina_parada ? 'parada' : ''}>
                  <time>{fechaCorta(f.fecha)}</time>
                  <b>{f.sintoma}</b>
                  {f.maquina_parada && <span className="badge rojo">Se paró {f.horas_parada ? `${f.horas_parada} h` : ''}</span>}
                  {f.accion && <span>Qué se hizo: {f.accion}</span>}
                  {f.causa_raiz && <span>Causa: {f.causa_raiz}</span>}
                  <small>Reportó: {f.reportado_por ?? '—'}</small>
                </li>
              ))}
            </ol>
          ))}
        {pestana === 'datos' && <DatosTecnicos a={a} pend={pend} />}
      </section>

      {reportando && (
        <Reportar
          activo={a}
          onCerrar={() => setReportando(false)}
          onListo={(f) => {
            setFallas((x) => [f, ...x])
            setPestana('historial')
          }}
        />
      )}
    </>
  )
}

function Tab({ id, actual, set, children }: { id: Pestana; actual: Pestana; set: (p: Pestana) => void; children: React.ReactNode }) {
  return (
    <button type="button" role="tab" aria-selected={actual === id} className={actual === id ? 'activa' : ''} onClick={() => set(id)}>
      {children}
    </button>
  )
}

function DatosTecnicos({ a, pend }: { a: Activo; pend: string[] }) {
  const filas: [string, string | number | null][] = [
    ['Código SAP', a.sap],
    ['Marca', a.marca],
    ['Modelo', a.modelo],
    ['N° de serie', a.serie],
    ['N° de placa', a.placa],
    ['Línea', a.linea],
    [a.tipo_dato ?? 'Dato técnico', a.dato_tecnico],
    ['Potencia (kW)', a.potencia_kw],
    ['Nota del inventario', a.observacion],
    ['Inventariado por', a.inventariador ? `${a.inventariador} (${a.fecha_registro ?? 's/f'})` : null],
  ]
  return (
    <>
      {pend.length > 0 && (
        <div className="pendientes">
          <b>Falta completar en campo:</b> {pend.join(' · ')}
        </div>
      )}
      <dl className="tabla-datos">
        {filas.map(([k, v]) => (
          <div key={k}><dt>{k}</dt><dd>{v ?? <i className="falta">sin dato</i>}</dd></div>
        ))}
      </dl>
      {a.foto_url && <a className="btn ghost" href={a.foto_url} target="_blank" rel="noreferrer">Ver foto del inventario (Quant)</a>}
    </>
  )
}
