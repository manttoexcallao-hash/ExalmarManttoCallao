import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Icono from '../components/Icono'
import TarjetaFalla from '../components/TarjetaFalla'
import { useCatalogo } from '../lib/contexto'
import { modoDemo } from '../lib/data'
import { useFallas } from '../lib/useFallas'
import { coincide, duracion, ESTADOS_FALLA } from '../lib/util'
import type { EstadoFalla, Falla } from '../lib/types'

const PESTANAS: EstadoFalla[] = ['abierta', 'en_atencion', 'resuelta']

export default function Reportes() {
  const { esTrabajador } = useCatalogo()
  return esTrabajador ? <MisReportes /> : <Bandeja />
}

/** Bandeja del jefe y de los encargados: nuevos, en atención y resueltos. */
function Bandeja() {
  const { activosPlanta, etapaDeActivo, etapas, esJefe, miEtapa } = useCatalogo()
  const { fallas, error, cambiar } = useFallas({ refrescarCada: 30000 })
  const [pestana, setPestana] = useState<EstadoFalla>('abierta')
  const [area, setArea] = useState<number | ''>('')
  const [busca, setBusca] = useState('')
  const [soloParadas, setSoloParadas] = useState(false)

  const porId = useMemo(() => new Map(activosPlanta.map((a) => [a.id, a])), [activosPlanta])
  const visibles = useMemo(
    () =>
      (fallas ?? []).filter((f) => {
        const a = porId.get(f.activo_id)
        if (!a) return false
        if (area && etapaDeActivo(a)?.id !== area) return false
        if (soloParadas && !f.maquina_parada) return false
        return !busca.trim() || coincide(`${a.descripcion} ${a.familia} ${f.sintoma} ${f.detalle ?? ''} ${f.reportado_por ?? ''}`, busca)
      }),
    [fallas, porId, area, soloParadas, busca, etapaDeActivo],
  )

  const cuenta = (e: EstadoFalla) => visibles.filter((f) => f.estado === e).length
  const lista = visibles
    .filter((f) => f.estado === pestana)
    .sort((x, y) =>
      pestana === 'resuelta'
        ? (y.resuelto_en ?? '').localeCompare(x.resuelto_en ?? '')
        : Number(y.maquina_parada) - Number(x.maquina_parada) || y.fecha.localeCompare(x.fecha),
    )

  const hace30 = Date.now() - 30 * 864e5
  const resueltas30 = visibles.filter((f) => f.resuelto_en && new Date(f.resuelto_en).getTime() > hace30)
  const promedio = promedioSolucion(resueltas30)
  const paradasAhora = visibles.filter((f) => f.estado !== 'resuelta' && f.maquina_parada).length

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

      <div className="kpis-reportes">
        <div className={`kpi ${cuenta('abierta') ? 'rojo' : ''}`}><b>{cuenta('abierta')}</b><span>nuevos sin atender</span></div>
        <div className={`kpi ${cuenta('en_atencion') ? 'ambar' : ''}`}><b>{cuenta('en_atencion')}</b><span>en atención</span></div>
        <div className={`kpi ${paradasAhora ? 'rojo' : ''}`}><b>{paradasAhora}</b><span>máquinas paradas ahora</span></div>
        <div className="kpi verde"><b>{resueltas30.length}</b><span>resueltos en 30 días</span></div>
        <div className="kpi"><b>{promedio ?? '—'}</b><span>tiempo promedio para resolver</span></div>
      </div>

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
      {fallas === null ? (
        <p className="vacio">Cargando…</p>
      ) : lista.length === 0 ? (
        <p className="vacio">
          <Icono nombre="check" tam={22} />{' '}
          {pestana === 'abierta' ? 'No hay reportes nuevos. ¡Todo en orden!' : pestana === 'en_atencion' ? 'Nadie está atendiendo un reporte ahora.' : 'Todavía no hay reportes resueltos.'}
        </p>
      ) : (
        <ul className="lista-fallas">
          {lista.map((f) => {
            const a = porId.get(f.activo_id)!
            return <TarjetaFalla key={f.id} f={f} activo={a} etapa={etapaDeActivo(a)} puedeGestionar onCambiar={cambiar} />
          })}
        </ul>
      )}
      {modoDemo && <p className="muted nota">Versión de prueba: los reportes se guardan solo en este navegador.</p>}
    </>
  )
}

/** Lo que reportó el trabajador interno y cómo va cada reporte. */
function MisReportes() {
  const { activosPlanta, etapaDeActivo, perfil } = useCatalogo()
  const { fallas, error } = useFallas({ refrescarCada: 30000 })
  const porId = useMemo(() => new Map(activosPlanta.map((a) => [a.id, a])), [activosPlanta])
  // en Supabase la base de datos ya devuelve solo los suyos; en la demo se filtra aquí
  const mias = (fallas ?? []).filter((f) => porId.has(f.activo_id) && (!modoDemo || f.created_by === perfil?.user_id))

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
          {mias.map((f) => {
            const a = porId.get(f.activo_id)!
            return <TarjetaFalla key={f.id} f={f} activo={a} etapa={etapaDeActivo(a)} />
          })}
        </ul>
      )}
    </>
  )
}

export function promedioSolucion(fs: Falla[]): string | null {
  const conFin = fs.filter((f) => f.resuelto_en)
  if (!conFin.length) return null
  const ms = conFin.reduce((s, f) => s + (new Date(f.resuelto_en!).getTime() - new Date(f.fecha).getTime()), 0) / conFin.length
  return duracion(new Date(0).toISOString(), new Date(ms).toISOString())
}
