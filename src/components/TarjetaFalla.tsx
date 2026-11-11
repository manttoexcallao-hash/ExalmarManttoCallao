import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icono from './Icono'
import { BotonDictar, NotaGuardada } from './Voz'
import type { CambioFalla } from '../lib/data'
import { duracion, enlaceWhatsapp, ESTADOS_FALLA, fechaCorta, haceCuanto, ICONO_ETAPA, iconoFamilia, subtitulo, titulo } from '../lib/util'
import type { Activo, Etapa, Falla } from '../lib/types'

/** Un reporte con su nota de voz, quién lo hizo y en qué va (reportado → atendiendo → resuelto). */
export default function TarjetaFalla({
  f,
  activo,
  etapa,
  conMaquina = true,
  puedeGestionar = false,
  onCambiar,
}: {
  f: Falla
  activo?: Activo
  etapa?: Etapa
  conMaquina?: boolean
  puedeGestionar?: boolean
  onCambiar?: (f: Falla, c: CambioFalla) => Promise<void>
}) {
  const [resolviendo, setResolviendo] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const est = ESTADOS_FALLA[f.estado]

  async function cambiar(c: CambioFalla) {
    if (!onCambiar) return
    setOcupado(true)
    try {
      await onCambiar(f, c)
    } finally {
      setOcupado(false)
    }
  }

  return (
    <li className={`tarjeta-falla est-${f.estado} ${f.maquina_parada && f.estado !== 'resuelta' ? 'parada' : ''}`}>
      <div className="tf-cab">
        {conMaquina && activo ? (
          <Link to={`/maquina/${activo.id}`} className="tf-maquina">
            <Icono nombre={iconoFamilia(activo.familia)} tam={26} />
            <span>
              <b>{titulo(activo)}</b>
              <small>{[subtitulo(activo), etapa?.nombre].filter(Boolean).join(' · ')}</small>
            </span>
          </Link>
        ) : conMaquina && etapa ? (
          <span className="tf-maquina">
            <Icono nombre={ICONO_ETAPA[etapa.codigo] ?? 'pieza'} tam={26} />
            <span>
              <b>{etapa.nombre}</b>
              <small>Máquina no indicada · en el área en general</small>
            </span>
          </span>
        ) : (
          <span className="muted">{fechaCorta(f.fecha)}</span>
        )}
        <span className={`badge ${est.clase}`}>{est.corto}</span>
      </div>

      <p className="tf-sintoma">
        {f.maquina_parada && <span className="badge rojo">Se paró{f.horas_parada ? ` ${f.horas_parada} h` : ''}</span>} {f.sintoma}
      </p>
      {f.detalle && <p className="tf-detalle">“{f.detalle}”</p>}
      {f.audio_path && <NotaGuardada ruta={f.audio_path} segundos={f.audio_segundos} />}
      {(f.accion || f.causa_raiz) && (
        <p className="tf-extra">
          {f.accion && <span><b>Se hizo:</b> {f.accion}</span>}
          {f.causa_raiz && <span><b>Causa:</b> {f.causa_raiz}</span>}
        </p>
      )}

      <ol className="tf-linea" aria-label="Seguimiento">
        <li className="hecho">
          <b>Reportado</b> <span>{haceCuanto(f.fecha)} · {f.reportado_por ?? '—'}</span>
        </li>
        <li className={f.atendido_en ? 'hecho' : ''}>
          <b>Atendiendo</b> <span>{f.atendido_en ? `${fechaCorta(f.atendido_en)} · ${f.atendido_por ?? ''}` : 'pendiente'}</span>
        </li>
        <li className={f.resuelto_en ? 'hecho' : ''}>
          <b>Resuelto</b>{' '}
          <span>{f.resuelto_en ? `${fechaCorta(f.resuelto_en)} · en ${duracion(f.fecha, f.resuelto_en)}` : 'pendiente'}</span>
        </li>
      </ol>
      {f.solucion && <p className="tf-solucion"><Icono nombre="llave" tam={16} /> <b>Solución:</b> {f.solucion}{f.resuelto_por ? ` (${f.resuelto_por})` : ''}</p>}

      <div className="tf-pie">
        {f.reportado_celular ? (
          <span className="tf-contacto">
            <a className="btn ghost chico" href={`tel:+51${f.reportado_celular}`}><Icono nombre="telefono" tam={15} /> {f.reportado_celular}</a>
            <a
              className="btn ghost chico wsp"
              href={enlaceWhatsapp(f.reportado_celular, `Hola ${f.reportado_por ?? ''}, sobre tu reporte de ${activo ? titulo(activo) : 'la máquina'}: `)}
              target="_blank"
              rel="noreferrer"
            >
              WhatsApp
            </a>
          </span>
        ) : (
          <span className="muted">{f.reportado_email ?? ''}</span>
        )}
        {puedeGestionar && (
          <span className="tf-acciones">
            {f.estado === 'abierta' && (
              <button type="button" className="btn chico" disabled={ocupado} onClick={() => cambiar({ estado: 'en_atencion' })}>Lo atiendo</button>
            )}
            {f.estado !== 'resuelta' && (
              <button type="button" className="btn chico verde" disabled={ocupado} onClick={() => setResolviendo(true)}>
                <Icono nombre="check" tam={16} /> Resolver
              </button>
            )}
            {f.estado === 'resuelta' && (
              <button type="button" className="btn ghost chico" disabled={ocupado} onClick={() => cambiar({ estado: 'abierta' })}>Reabrir</button>
            )}
          </span>
        )}
      </div>

      {resolviendo && (
        <Resolver
          f={f}
          onCerrar={() => setResolviendo(false)}
          onGuardar={async (c) => {
            await cambiar(c)
            setResolviendo(false)
          }}
        />
      )}
    </li>
  )
}

function Resolver({ f, onCerrar, onGuardar }: { f: Falla; onCerrar: () => void; onGuardar: (c: CambioFalla) => Promise<void> }) {
  const [solucion, setSolucion] = useState('')
  const [causa, setCausa] = useState(f.causa_raiz ?? '')
  const [horas, setHoras] = useState(f.horas_parada?.toString() ?? '')
  const [error, setError] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onCerrar])

  async function guardar() {
    setGuardando(true)
    setError(null)
    try {
      await onGuardar({
        estado: 'resuelta',
        solucion: solucion.trim() || null,
        causa_raiz: causa.trim() || null,
        horas_parada: f.maquina_parada && horas ? Number(horas) : f.horas_parada,
      })
    } catch (e) {
      setError((e as Error).message)
      setGuardando(false)
    }
  }

  return (
    <div className="modal-fondo" role="presentation" onClick={onCerrar}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="res-titulo" onClick={(e) => e.stopPropagation()}>
        <h2 id="res-titulo">Cerrar el reporte</h2>
        <p className="muted">{f.sintoma}</p>
        <label>
          <span className="label-fila">¿Qué se hizo para arreglarlo? <BotonDictar onTexto={(t) => setSolucion((x) => (x ? `${x} ${t}` : t))} /></span>
          <textarea rows={3} value={solucion} onChange={(e) => setSolucion(e.target.value)} placeholder="Ej.: se tensó la cadena y se lubricó la pista" autoFocus />
        </label>
        <label>¿Cuál fue la causa?<input value={causa} onChange={(e) => setCausa(e.target.value)} placeholder="Ej.: cadena destemplada por atoro de camaroncillo" /></label>
        {f.maquina_parada && (
          <label>Horas que estuvo parada
            <input type="number" min="0" step="0.5" inputMode="decimal" value={horas} onChange={(e) => setHoras(e.target.value)} />
          </label>
        )}
        {error && <div className="alerta">{error}</div>}
        <div className="modal-acciones">
          <button type="button" className="btn ghost" onClick={onCerrar}>Cancelar</button>
          <button type="button" className="btn grande verde" disabled={guardando} onClick={guardar}>{guardando ? 'Guardando…' : 'Marcar como resuelto'}</button>
        </div>
      </div>
    </div>
  )
}
