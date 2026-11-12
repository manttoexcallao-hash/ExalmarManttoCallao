import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import Icono from '../components/Icono'
import TarjetaFalla from '../components/TarjetaFalla'
import { useCatalogo } from '../lib/contexto'
import { modoDemo } from '../lib/data'
import { useFallas } from '../lib/useFallas'
import { coincide, ESTADOS_FALLA, promedioSolucion } from '../lib/util'
import type { EstadoFalla, Falla } from '../lib/types'

const PESTANAS: EstadoFalla[] = ['abierta', 'en_atencion', 'resuelta']

export default function Reportes() {
  const { esTrabajador } = useCatalogo()
  return esTrabajador ? <MisReportes /> : <Bandeja />
}

/** Bandeja del jefe y de los encargados: nuevos, en atención y resueltos. */
function Bandeja() {
  const { etapas, esJefe, miEtapa } = useCatalogo()
  const { fallas, error, cambiar, activoDe, etapaDe } = useFallas({ refrescarCada: 30000 })
  const [pestana, setPestana] = useState<EstadoFalla>('abierta')
  const [area, setArea] = useState<number | ''>('')
  const [busca, setBusca] = useState('')
  const [soloParadas, setSoloParadas] = useState(false)

  const pasaFiltro = (f: Falla) => {
    const a = activoDe(f)
    const e = etapaDe(f)
    const texto = `${a?.descripcion ?? ''} ${a?.familia ?? ''} ${e?.nombre ?? ''} ${f.sintoma} ${f.detalle ?? ''} ${f.reportado_por ?? ''}`
    return (!area || e?.id === area) && (!soloParadas || f.maquina_parada) && coincide(texto, busca)
  }
  const visibles = (fallas ?? []).filter(pasaFiltro)
  const cuenta = (e: EstadoFalla) => visibles.filter((f) => f.estado === e).length
  const lista = ordenar(visibles.filter((f) => f.estado === pestana), pestana)

  return (
    <>
      <div className="titulo-accion">
        <div>
          <h1>Reportes de fallas</h1>
          <p className="muted">
            {esJefe ? 'Todo lo que se reporta en la planta.' : `Lo que se reporta en ${miEtapa?.nombre ?? 'tu área'}.`} Se actualiza solo cada 30 segundos.
          </p>
        </div>
        <Link to="/reportar" className="btn grande peligro"><Icono nombre="alerta" tam={20} /> Nuevo reporte</Link>
      </div>

      <KpisBandeja visibles={visibles} />

      <div className="pestanas" role="tablist">
        {PESTANAS.map((e) => (
          <button key={e} type="button" role="tab" aria-selected={pestana === e} className={pestana === e ? 'activa' : ''} onClick={() => setPestana(e)}>
            {ESTADOS_FALLA[e].corto} <span className={`contador ${ESTADOS_FALLA[e].clase}`}>{cuenta(e)}</span>
          </button>
        ))}
      </div>

      <div className="filtros">
        <label className="buscador chico">
          <Icono nombre="lupa" tam={18} />
          <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar máquina, falla o persona" />
        </label>
        {esJefe && (
          <select value={area} onChange={(e) => setArea(e.target.value ? Number(e.target.value) : '')} aria-label="Área">
            <option value="">Todas las áreas</option>
            {etapas.filter((e) => e.estado === 'activo').map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
          </select>
        )}
        <label className="check"><input type="checkbox" checked={soloParadas} onChange={(e) => setSoloParadas(e.target.checked)} /> Solo los que pararon la máquina</label>
        <Link to="/historial" className="btn ghost chico"><Icono nombre="historial" tam={16} /> Ver histórico</Link>
      </div>

      {error && <div className="alerta">{error}</div>}
      <ListaBandeja cargando={fallas === null} lista={lista} pestana={pestana}>
        {(f) => <TarjetaFalla key={f.id} f={f} activo={activoDe(f)} etapa={etapaDe(f)} puedeGestionar onCambiar={cambiar} />}
      </ListaBandeja>
      {modoDemo && <p className="muted nota">Versión de prueba: los reportes se guardan solo en este navegador.</p>}
    </>
  )
}

/** Lo que reportó el trabajador interno y cómo va cada reporte. */
function MisReportes() {
  const { fallas, error, activoDe, etapaDe } = useFallas({ refrescarCada: 30000 })
  const mias = fallas ?? []

  return (
    <>
      <div className="titulo-accion">
        <div>
          <h1>Mis reportes</h1>
          <p className="muted">Aquí ves si ya están atendiendo lo que reportaste.</p>
        </div>
        <Link to="/" className="btn grande peligro"><Icono nombre="alerta" tam={20} /> Reportar otra falla</Link>
      </div>
      {error && <div className="alerta">{error}</div>}
      {fallas === null ? (
        <p className="vacio">Cargando…</p>
      ) : mias.length === 0 ? (
        <p className="vacio"><Icono nombre="check" tam={22} /> Todavía no has reportado nada.</p>
      ) : (
        <ul className="lista-fallas">
          {mias.map((f) => (
            <TarjetaFalla key={f.id} f={f} activo={activoDe(f)} etapa={etapaDe(f)} />
          ))}
        </ul>
      )}
    </>
  )
}

function ordenar(fs: Falla[], pestana: EstadoFalla) {
  if (pestana === 'resuelta') return [...fs].sort((x, y) => (y.resuelto_en ?? '').localeCompare(x.resuelto_en ?? ''))
  // primero las que pararon la máquina, luego las más nuevas
  return [...fs].sort((x, y) => Number(y.maquina_parada) - Number(x.maquina_parada) || y.fecha.localeCompare(x.fecha))
}

function KpisBandeja({ visibles }: { visibles: Falla[] }) {
  const hace30 = Date.now() - 30 * 864e5
  const resueltas30 = visibles.filter((f) => f.resuelto_en && new Date(f.resuelto_en).getTime() > hace30)
  const abiertas = visibles.filter((f) => f.estado === 'abierta').length
  const enAtencion = visibles.filter((f) => f.estado === 'en_atencion').length
  const paradas = visibles.filter((f) => f.estado !== 'resuelta' && f.maquina_parada).length
  return (
    <div className="kpis-reportes">
      <div className={`kpi ${abiertas ? 'rojo' : ''}`}><b>{abiertas}</b><span>nuevos sin atender</span></div>
      <div className={`kpi ${enAtencion ? 'ambar' : ''}`}><b>{enAtencion}</b><span>en atención</span></div>
      <div className={`kpi ${paradas ? 'rojo' : ''}`}><b>{paradas}</b><span>máquinas inoperativas ahora</span></div>
      <div className="kpi verde"><b>{resueltas30.length}</b><span>resueltos en 30 días</span></div>
      <div className="kpi"><b>{promedioSolucion(resueltas30) ?? '—'}</b><span>tiempo promedio para resolver</span></div>
    </div>
  )
}

const VACIO: Record<EstadoFalla, string> = {
  abierta: 'No hay reportes nuevos. ¡Todo en orden!',
  en_atencion: 'Nadie está atendiendo un reporte ahora.',
  resuelta: 'Todavía no hay reportes resueltos.',
}

function ListaBandeja({ cargando, lista, pestana, children }: { cargando: boolean; lista: Falla[]; pestana: EstadoFalla; children: (f: Falla) => ReactNode }) {
  if (cargando) return <p className="vacio">Cargando…</p>
  if (!lista.length) return <p className="vacio"><Icono nombre="check" tam={22} /> {VACIO[pestana]}</p>
  return <ul className="lista-fallas">{lista.map(children)}</ul>
}
