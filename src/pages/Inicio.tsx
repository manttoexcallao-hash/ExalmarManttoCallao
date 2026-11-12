import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Icono from '../components/Icono'
import { useCatalogo } from '../lib/contexto'
import { listarFallas, listarPerfiles } from '../lib/data'
import { ESTADOS, ICONO_ETAPA, subtitulo, titulo } from '../lib/util'
import type { Activo, EstadoActivo, Etapa, Falla } from '../lib/types'
import Area from './Area'

export default function Inicio() {
  const { esJefe, miEtapa } = useCatalogo()
  if (!esJefe) {
    return miEtapa ? <Area codigo={miEtapa.codigo} /> : <p className="vacio">Tu área todavía no está disponible.</p>
  }
  return <PanelJefe />
}

type Conteo = Record<EstadoActivo, number>
const ORDEN_ESTADOS: EstadoActivo[] = ['operativo', 'observado', 'fuera_de_servicio']

function contar(lista: Activo[]): Conteo {
  const c: Conteo = { operativo: 0, observado: 0, fuera_de_servicio: 0 }
  lista.forEach((a) => c[a.estado]++)
  return c
}

function PanelJefe() {
  const { perfil, etapas, activos, sistemas } = useCatalogo()
  const [fallas, setFallas] = useState<Falla[]>([])
  const [esperan, setEsperan] = useState(0)
  const [explotado, setExplotado] = useState(false)

  useEffect(() => {
    listarFallas().then(setFallas).catch(() => setFallas([]))
    listarPerfiles().then((p) => setEsperan(p.filter((x) => !x.rol).length)).catch(() => undefined)
  }, [])

  const datos = useMemo(() => {
    const etapaDeSistema = new Map(sistemas.map((s) => [s.id, s.etapa_id]))
    const maquinas = activos.filter((a) => a.clasificacion === 'equipo')
    const porEtapa = new Map<number, Activo[]>()
    maquinas.forEach((a) => {
      const e = etapaDeSistema.get(a.sistema_id)
      if (e != null) porEtapa.set(e, [...(porEtapa.get(e) ?? []), a])
    })
    const hace7 = Date.now() - 7 * 864e5
    const hace30 = Date.now() - 30 * 864e5
    const f30 = fallas.filter((f) => new Date(f.fecha).getTime() > hace30)
    const vecesPorActivo = new Map<number, number>()
    f30.forEach((f) => f.activo_id != null && vecesPorActivo.set(f.activo_id, (vecesPorActivo.get(f.activo_id) ?? 0) + 1))
    const porId = new Map(activos.map((a) => [a.id, a]))
    const top = [...vecesPorActivo.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([id, n]) => ({ a: porId.get(id), n }))
      .filter((x): x is { a: Activo; n: number } => !!x.a)
    return {
      maquinas,
      total: contar(maquinas),
      porEtapa,
      semana: fallas.filter((f) => new Date(f.fecha).getTime() > hace7).length,
      sinResolver: fallas.filter((f) => f.estado !== 'resuelta').length,
      horas30: f30.reduce((s, f) => s + (f.horas_parada ?? 0), 0),
      top,
      porCompletar: activos.filter((a) => a.pendientes).length,
    }
  }, [activos, sistemas, fallas])

  const orden = [...etapas].sort((a, b) => a.orden - b.orden)
  const { total } = datos
  const n = datos.maquinas.length || 1
  const pctBien = Math.round((total.operativo / n) * 100)

  return (
    <>
      <section className="saludo">
        <h1>Hola, {perfil?.nombre ?? 'jefe'}</h1>
        <p>Así está la planta en este momento.</p>
      </section>

      {/* ---------------- Tablero de estado ---------------- */}
      <section className="tablero">
        <div className="tablero-dona panel">
          <Dona conteo={total} />
          <div>
            <p className="dona-titulo"><b>{pctBien}%</b> de las {datos.maquinas.length} máquinas funciona bien</p>
            <ul className="leyenda-estados">
              {ORDEN_ESTADOS.map((e) => (
                <li key={e} className={e}>
                  <i /> <b>{total[e]}</b> {ESTADOS[e].texto.toLowerCase()}
                </li>
              ))}
            </ul>
            {total.observado + total.fuera_de_servicio > 0 && (
              <Link className="btn ghost" to="/buscar?estado=mal">Ver las que tienen problema</Link>
            )}
          </div>
        </div>

        <div className="tablero-kpis">
          <Link to="/reportes" className={`tile ${datos.sinResolver ? 'rojo' : ''}`}><Icono nombre="alerta" tam={24} /><b>{datos.sinResolver}</b><span>{datos.sinResolver === 1 ? 'reporte sin resolver' : 'reportes sin resolver'} · {datos.semana} esta semana</span></Link>
          <Link to="/historial" className="tile"><Icono nombre="reloj" tam={24} /><b>{datos.horas30} h</b><span>de máquina parada en 30 días</span></Link>
          <Link to="/pendientes" className="tile amarillo"><Icono nombre="lista" tam={24} /><b>{datos.porCompletar}</b><span>fichas con datos por completar</span></Link>
          <Link to="/equipo" className={`tile ${esperan ? 'amarillo' : ''}`}><Icono nombre="equipo" tam={24} /><b>{esperan}</b><span>{esperan === 1 ? 'persona espera su área' : 'personas esperan su área'}</span></Link>
        </div>

        <div className="panel tablero-etapas">
          <h2>Estado por etapa</h2>
          <ul className="barras-etapa">
            {orden.map((e) => {
              const lista = datos.porEtapa.get(e.id) ?? []
              const c = contar(lista)
              if (e.estado !== 'activo') {
                return (
                  <li key={e.id} className="cerrada">
                    <div title="Esta etapa todavía está en desarrollo">
                      <span className="be-nombre">{e.orden}. {e.nombre}</span>
                      <span className="be-desarrollo">En desarrollo</span>
                    </div>
                  </li>
                )
              }
              return (
                <li key={e.id}>
                  <Link to={`/area/${e.codigo}`} title={`Abrir ${e.nombre}`}>
                    <span className="be-nombre">{e.orden}. {e.nombre}</span>
                    <BarraEstado conteo={c} />
                    <span className="be-num">{lista.length}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>

        <div className="panel tablero-top">
          <h2>Máquinas con más reportes</h2>
          <p className="muted nota">Últimos 30 días</p>
          {datos.top.length === 0 ? (
            <p className="vacio"><Icono nombre="check" tam={20} /> Sin reportes en los últimos 30 días.</p>
          ) : (
            <ol className="top-lista">
              {datos.top.map(({ a, n: veces }) => (
                <li key={a.id}>
                  <Link to={`/maquina/${a.id}`}>
                    <span>{titulo(a)}{subtitulo(a) ? <small> · {subtitulo(a)}</small> : null}</span>
                    <b>{veces}</b>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>

      {/* ---------------- Diagrama de flujo ---------------- */}
      <div className="titulo-accion diagrama-titulo">
        <div>
          <h2 className="seccion">Diagrama de flujo de la planta</h2>
          <p className="muted">
            Por ahora están habilitadas las etapas 1 y 2; las demás están en desarrollo.{' '}
            {explotado
              ? 'Cada cuadrito es una máquina, con el color de su estado. Tócalo para abrir su ficha.'
              : 'Del barco al saco de harina. Toca una etapa para entrar, o explosiona el diagrama para ver cada máquina.'}
          </p>
        </div>
        <div className="botones-diagrama">
        <Link to="/flujograma" className="btn grande ghost"><Icono nombre="flecha" tam={20} /> Ver flujograma completo</Link>
        <button type="button" className={`btn grande ${explotado ? 'ghost' : ''}`} onClick={() => setExplotado(!explotado)} aria-expanded={explotado}>
          <Icono nombre={explotado ? 'lista' : 'lupa'} tam={20} /> {explotado ? 'Contraer diagrama' : 'Explosionar: ver cada máquina'}
        </button>
        </div>
      </div>

      {explotado ? (
        <DiagramaExplotado etapas={orden.filter((e) => e.estado === 'activo')} />
      ) : (
        <ol className="viaje">
          {orden.map((e) => {
            const lista = datos.porEtapa.get(e.id) ?? []
            const c = contar(lista)
            if (e.estado !== 'activo') {
              return (
                <li key={e.id} className="cerrada">
                  <div title="Esta etapa se habilitará en la siguiente fase">
                    <span className="viaje-icono"><Icono nombre={ICONO_ETAPA[e.codigo] ?? 'pieza'} tam={30} /></span>
                    <span className="viaje-num">Paso {e.orden}</span>
                    <b>{e.nombre}</b>
                    <span className="viaje-txt">{e.explicacion}</span>
                    <span className="badge gris"><Icono nombre="reloj" tam={14} /> En desarrollo</span>
                  </div>
                </li>
              )
            }
            return (
              <li key={e.id} className="abierta">
                <Link to={`/area/${e.codigo}`}>
                  <span className="viaje-icono"><Icono nombre={ICONO_ETAPA[e.codigo] ?? 'pieza'} tam={30} /></span>
                  <span className="viaje-num">Paso {e.orden}</span>
                  <b>{e.nombre}</b>
                  <span className="viaje-txt">{e.explicacion}</span>
                  <BarraEstado conteo={c} />
                  <span className="viaje-pie">
                    {lista.length} máquinas
                    {c.fuera_de_servicio > 0 && <span className="badge rojo">{c.fuera_de_servicio} inoperativas</span>}
                    {c.observado > 0 && <span className="badge warn">{c.observado} revisar</span>}
                  </span>
                </Link>
              </li>
            )
          })}
        </ol>
      )}
    </>
  )
}

function DiagramaExplotado({ etapas }: { etapas: Etapa[] }) {
  const { sistemasDe, activosDe } = useCatalogo()
  return (
    <>
      <ul className="leyenda-estados en-linea">
        {ORDEN_ESTADOS.map((e) => <li key={e} className={e}><i /> {ESTADOS[e].texto}</li>)}
      </ul>
      <ol className="explotado">
        {etapas.map((e) => (
          <li key={e.id} className="exp-etapa">
            <Link to={`/area/${e.codigo}`} className="exp-cab">
              <span className="viaje-icono chico"><Icono nombre={ICONO_ETAPA[e.codigo] ?? 'pieza'} tam={22} /></span>
              <span><small>Paso {e.orden}</small><b>{e.nombre}</b></span>
            </Link>
            <div className="exp-sistemas">
              {sistemasDe(e.id).map((s) => {
                const maquinas = activosDe(s.id).filter((a) => a.clasificacion === 'equipo')
                if (!maquinas.length) return null
                return (
                  <div key={s.id} className="exp-sistema">
                    <Link to={`/area/${e.codigo}?parte=${s.codigo}`} className="exp-sis-nombre">{s.nombre}</Link>
                    <div className="puntos">
                      {maquinas.map((a) => (
                        <Link
                          key={a.id}
                          to={`/maquina/${a.id}`}
                          className={`punto ${a.estado}`}
                          title={`${titulo(a)}${subtitulo(a) ? ` · ${subtitulo(a)}` : ''} — ${ESTADOS[a.estado].texto}`}
                          aria-label={`${titulo(a)}: ${ESTADOS[a.estado].texto}`}
                        />
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          </li>
        ))}
      </ol>
    </>
  )
}

function BarraEstado({ conteo }: { conteo: Conteo }) {
  const total = conteo.operativo + conteo.observado + conteo.fuera_de_servicio
  if (!total) return <span className="barra-estado vacia" />
  return (
    <span className="barra-estado" role="img" aria-label={`${conteo.operativo} bien, ${conteo.observado} en observación, ${conteo.fuera_de_servicio} inoperativas`}>
      {ORDEN_ESTADOS.map((e) => conteo[e] > 0 && <span key={e} className={e} style={{ flex: conteo[e] }} />)}
    </span>
  )
}

function Dona({ conteo }: { conteo: Conteo }) {
  const total = conteo.operativo + conteo.observado + conteo.fuera_de_servicio || 1
  const r = 52
  const C = 2 * Math.PI * r
  let acumulado = 0
  const colores: Record<EstadoActivo, string> = { operativo: 'var(--verde)', observado: 'var(--ambar)', fuera_de_servicio: 'var(--rojo)' }
  return (
    <svg viewBox="0 0 140 140" width="140" height="140" className="dona" aria-hidden="true">
      <circle cx="70" cy="70" r={r} fill="none" stroke="#e6ecf1" strokeWidth="18" />
      {ORDEN_ESTADOS.map((e) => {
        const largo = (conteo[e] / total) * C
        const el = largo > 0 && (
          <circle
            key={e}
            cx="70"
            cy="70"
            r={r}
            fill="none"
            stroke={colores[e]}
            strokeWidth="18"
            strokeDasharray={`${Math.max(largo - 2, 0)} ${C}`}
            strokeDashoffset={-acumulado}
            transform="rotate(-90 70 70)"
          />
        )
        acumulado += largo
        return el
      })}
    </svg>
  )
}
