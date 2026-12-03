import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Icono from '../components/Icono'
import TarjetaFalla from '../components/TarjetaFalla'
import { useCatalogo } from '../lib/contexto'
import { useFallas } from '../lib/useFallas'
import { coincide, ESTADOS_FALLA, promedioSolucion, subtitulo, titulo } from '../lib/util'
import type { Activo, EstadoFalla, Falla } from '../lib/types'

type Rango = '7' | '30' | '90' | '365' | 'todo'
const RANGOS: [Rango, string][] = [['7', '7 días'], ['30', '30 días'], ['90', '3 meses'], ['365', '1 año'], ['todo', 'Todo']]

/** Histórico de fallas: filtros, gráficos simples, línea de tiempo y descarga para Excel. */
export default function Historial() {
  const { sistema, etapas, esJefe, miEtapa } = useCatalogo()
  const { fallas, error, cambiar, activoDe, etapaDe } = useFallas()
  const [rango, setRango] = useState<Rango>('90')
  const [area, setArea] = useState<number | ''>('')
  const [estado, setEstado] = useState<EstadoFalla | ''>('')
  const [busca, setBusca] = useState('')
  const [abierto, setAbierto] = useState<number | null>(null)


  const lista = useMemo(() => {
    const desde = rango === 'todo' ? 0 : Date.now() - Number(rango) * 864e5
    const q = busca.trim()
    return (fallas ?? []).filter((f) => {
      const a = activoDe(f)
      const e = etapaDe(f)
      if (new Date(f.fecha).getTime() < desde) return false
      if (area && e?.id !== area) return false
      if (estado && f.estado !== estado) return false
      return !q || coincide(`${a?.descripcion ?? ''} ${a?.familia ?? ''} ${e?.nombre ?? ''} ${f.sintoma} ${f.detalle ?? ''} ${f.solucion ?? ''} ${f.reportado_por ?? ''}`, q)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fallas, rango, area, estado, busca])

  const r = useMemo(() => resumir(lista, activoDe, rango), [lista, activoDe, rango])

  function descargar() {
    const filas = [
      ['Fecha', 'Área', 'Grupo', 'Máquina', 'Detalle máquina', 'Qué pasó', 'Comentario', 'Nota de voz', 'Se paró', 'Horas parada', 'Estado', 'Reportó', 'Celular', 'Atendió', 'Resolvió', 'Fecha resuelto', 'Solución', 'Causa'],
      ...lista.map((f) => {
        const a = activoDe(f)
        return [
          new Date(f.fecha).toLocaleString('es-PE'), etapaDe(f)?.nombre ?? '', a ? sistema(a.sistema_id)?.nombre ?? '' : '', a ? titulo(a) : 'No indicada', a ? subtitulo(a) ?? '' : '',
          f.sintoma, f.detalle ?? '', f.audio_path ? 'Sí' : 'No', f.maquina_parada ? 'Sí' : 'No', f.horas_parada ?? '', ESTADOS_FALLA[f.estado].corto,
          f.reportado_por ?? '', f.reportado_celular ?? '', f.atendido_por ?? '', f.resuelto_por ?? '',
          f.resuelto_en ? new Date(f.resuelto_en).toLocaleString('es-PE') : '', f.solucion ?? '', f.causa_raiz ?? '',
        ]
      }),
    ]
    // Un texto que empieza con = + - @ Excel lo trataría como fórmula: se le antepone un apóstrofo.
    const celda = (v: unknown) => {
      const t = String(v)
      return `"${(/^[=+\-@\t\r]/.test(t) ? `'${t}` : t).replace(/"/g, '""')}"`
    }
    const csv = filas.map((fila) => fila.map(celda).join(';')).join('\r\n')
    const enlace = document.createElement('a')
    enlace.href = `data:text/csv;charset=utf-8,${encodeURIComponent('\ufeff' + csv)}`
    enlace.download = `historico-fallas-${new Date().toISOString().slice(0, 10)}.csv`
    enlace.click()
  }

  // agrupar la línea de tiempo por día
  const porDia = useMemo(() => {
    const m = new Map<string, Falla[]>()
    lista.forEach((f) => {
      const t = new Date(f.fecha).toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
      const d = t.charAt(0).toUpperCase() + t.slice(1)
      m.set(d, [...(m.get(d) ?? []), f])
    })
    return [...m.entries()]
  }, [lista])

  return (
    <>
      <div className="titulo-accion">
        <div>
          <h1>Histórico de fallas</h1>
          <p className="muted">{esJefe ? 'Todo lo que pasó en la planta' : `Todo lo que pasó en ${miEtapa?.nombre ?? 'tu área'}`}: qué falló, cuándo, quién lo reportó y cómo se resolvió.</p>
        </div>
        <button type="button" className="btn ghost" onClick={descargar} disabled={!lista.length}>
          <Icono nombre="descarga" tam={18} /> Descargar para Excel
        </button>
      </div>

      <div className="filtros">
        <div className="segmentos" role="group" aria-label="Periodo">
          {RANGOS.map(([v, t]) => (
            <button key={v} type="button" className={rango === v ? 'activo' : ''} aria-pressed={rango === v} onClick={() => setRango(v)}>{t}</button>
          ))}
        </div>
        {esJefe && (
          <select value={area} onChange={(e) => setArea(e.target.value ? Number(e.target.value) : '')} aria-label="Área">
            <option value="">Todas las áreas</option>
            {etapas.filter((e) => e.estado === 'activo').map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
          </select>
        )}
        <select value={estado} onChange={(e) => setEstado(e.target.value as EstadoFalla | '')} aria-label="Estado">
          <option value="">Todos los estados</option>
          {(Object.keys(ESTADOS_FALLA) as EstadoFalla[]).map((e) => <option key={e} value={e}>{ESTADOS_FALLA[e].corto}</option>)}
        </select>
        <label className="buscador chico">
          <Icono nombre="lupa" tam={18} />
          <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Máquina, falla, solución…" />
        </label>
      </div>

      {error && <div className="alerta">{error}</div>}

      <div className="kpis-reportes">
        <div className="kpi"><b>{lista.length}</b><span>reportes en el periodo</span></div>
        <div className={`kpi ${r.paradas ? 'rojo' : ''}`}><b>{r.paradas}</b><span>pararon la máquina</span></div>
        <div className="kpi"><b>{r.horas} h</b><span>de máquina parada</span></div>
        <div className="kpi verde"><b>{r.pctResueltos}%</b><span>ya resueltos</span></div>
        <div className="kpi"><b>{promedioSolucion(lista) ?? '—'}</b><span>en promedio para resolver</span></div>
      </div>

      {lista.length > 0 && (
        <section className="graficos-hist">
          <div className="panel">
            <h2>Reportes por {r.unidad}</h2>
            <div className="columnas" role="img" aria-label={`Reportes por ${r.unidad}`}>
              {r.serie.map((p, i) => (
                <div key={p.etiqueta} className="col" title={`${p.etiqueta}: ${p.n} reporte${p.n === 1 ? '' : 's'}`}>
                  <span className="col-num">{p.n || ''}</span>
                  <span className="col-barra" style={{ height: `${(p.n / r.maxSerie) * 100}%`, animationDelay: `${i * 30}ms` }} />
                  <small>{p.etiqueta}</small>
                </div>
              ))}
            </div>
          </div>
          <Ranking titulo="Máquinas que más fallan" filas={r.topMaquinas.map(([a, n]) => ({ clave: String(a.id), texto: `${titulo(a)}${subtitulo(a) ? ` · ${subtitulo(a)}` : ''}`, n, enlace: `/maquina/${a.id}` }))} />
          <Ranking titulo="Lo que más se reporta" filas={r.topSintomas.map(([s, n]) => ({ clave: s, texto: s, n }))} />
        </section>
      )}

      {fallas === null ? (
        <p className="vacio">Cargando…</p>
      ) : lista.length === 0 ? (
        <p className="vacio"><Icono nombre="check" tam={22} /> No hay reportes con estos filtros.</p>
      ) : (
        <div className="linea-tiempo">
          {porDia.map(([dia, fs]) => (
            <section key={dia} className="lt-dia">
              <h3><Icono nombre="calendario" tam={18} /> {dia} <small>{fs.length} reporte{fs.length === 1 ? '' : 's'}</small></h3>
              <ul className="lt-items">
                {fs.map((f) => {
                  const a = activoDe(f)
                  return abierto === f.id ? (
                    <TarjetaFalla key={f.id} f={f} activo={a} etapa={etapaDe(f)} puedeGestionar onCambiar={cambiar} />
                  ) : (
                    <li key={f.id} className={`lt-item est-${f.estado}`}>
                      <button type="button" onClick={() => setAbierto(f.id)}>
                        <time>{new Date(f.fecha).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}</time>
                        <span>
                          <b>{a ? `${titulo(a)}${subtitulo(a) ? ` · ${subtitulo(a)}` : ''}` : `${etapaDe(f)?.nombre ?? 'Área'} (sin máquina)`}</b>
                          <small>{f.sintoma}{f.audio_path ? ' · 🎙 nota de voz' : ''} · {f.reportado_por ?? '—'}</small>
                        </span>
                        <span className={`badge ${ESTADOS_FALLA[f.estado].clase}`}>{ESTADOS_FALLA[f.estado].corto}</span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  )
}

function Ranking({ titulo: t, filas }: { titulo: string; filas: { clave: string; texto: string; n: number; enlace?: string }[] }) {
  const max = Math.max(1, ...filas.map((f) => f.n))
  return (
    <div className="panel">
      <h2>{t}</h2>
      {filas.length === 0 ? (
        <p className="muted">Sin datos.</p>
      ) : (
        <ol className="ranking">
          {filas.map((f, i) => {
            const contenido = (
              <>
                <span className="rk-texto">{f.texto}</span>
                <span className="rk-barra"><i style={{ width: `${(f.n / max) * 100}%`, animationDelay: `${i * 60}ms` }} /></span>
                <b>{f.n}</b>
              </>
            )
            return <li key={f.clave} title={`${f.texto}: ${f.n}`}>{f.enlace ? <Link to={f.enlace}>{contenido}</Link> : <div>{contenido}</div>}</li>
          })}
        </ol>
      )}
    </div>
  )
}

function resumir(lista: Falla[], activoDe: (f: Falla) => Activo | undefined, rango: Rango) {
  const paradas = lista.filter((f) => f.maquina_parada).length
  const horas = lista.reduce((s, f) => s + (f.horas_parada ?? 0), 0)
  const pctResueltos = lista.length ? Math.round((lista.filter((f) => f.estado === 'resuelta').length / lista.length) * 100) : 0

  // serie: por día (7/30 días) o por semana (más largo)
  const porDia = rango === '7' || rango === '30'
  const unidad = porDia ? 'día' : 'semana'
  const pasos = rango === '7' ? 7 : rango === '30' ? 30 : 12
  const tam = porDia ? 864e5 : 7 * 864e5
  const hoy = new Date()
  hoy.setHours(23, 59, 59, 999)
  const serie = Array.from({ length: pasos }, (_, i) => {
    const fin = hoy.getTime() - (pasos - 1 - i) * tam
    const ini = fin - tam
    const d = new Date(fin)
    return {
      etiqueta: porDia ? `${d.getDate()}/${d.getMonth() + 1}` : `sem ${d.getDate()}/${d.getMonth() + 1}`,
      n: lista.filter((f) => {
        const t = new Date(f.fecha).getTime()
        return t > ini && t <= fin
      }).length,
    }
  })

  const cuenta = <K,>(claves: K[]) => {
    const m = new Map<K, number>()
    claves.forEach((k) => m.set(k, (m.get(k) ?? 0) + 1))
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6)
  }
  const topMaquinas = cuenta(lista.map(activoDe).filter((a): a is Activo => !!a))
  const topSintomas = cuenta(lista.flatMap((f) => f.sintoma.split(';').map((s) => s.trim()).filter(Boolean)))

  return { paradas, horas, pctResueltos, serie, unidad, maxSerie: Math.max(1, ...serie.map((p) => p.n)), topMaquinas, topSintomas }
}
