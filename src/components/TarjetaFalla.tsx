import { useState } from 'react'
import { Link } from 'react-router-dom'
import Comentarios from './Comentarios'
import Dialogo from './Dialogo'
import Icono from './Icono'
import { BotonDictar, NotaGuardada } from './Voz'
import type { CambioFalla } from '../lib/data'
import { duracion, enlaceWhatsapp, ESTADOS_FALLA, fechaCorta, haceCuanto, ICONO_ETAPA, iconoFamilia, subtitulo, titulo } from '../lib/util'
import type { Activo, Etapa, Falla } from '../lib/types'
import { mostrarCelular, telHref } from '../lib/telefono'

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
  const paradaAbierta = f.maquina_parada && f.estado !== 'resuelta'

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
    <li className={`tarjeta-falla est-${f.estado} ${paradaAbierta ? 'parada' : ''}`}>
      <div className="tf-cab">
        <Cabecera f={f} activo={activo} etapa={etapa} conMaquina={conMaquina} />
        <span className={`badge ${ESTADOS_FALLA[f.estado].clase}`}>{ESTADOS_FALLA[f.estado].corto}</span>
      </div>
      <Contenido f={f} />
      <LineaSeguimiento f={f} />
      <Comentarios fallaId={f.id} />
      <div className="tf-pie">
        <Contacto f={f} activo={activo} />
        {puedeGestionar && <Acciones f={f} ocupado={ocupado} onCambiar={cambiar} onResolver={() => setResolviendo(true)} />}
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

function Cabecera({ f, activo, etapa, conMaquina }: { f: Falla; activo?: Activo; etapa?: Etapa; conMaquina: boolean }) {
  if (!conMaquina) return <span className="muted">{fechaCorta(f.fecha)}</span>
  if (activo) {
    return (
      <Link to={`/maquina/${activo.id}`} className="tf-maquina">
        <Icono nombre={iconoFamilia(activo.familia)} tam={26} />
        <span>
          <b>{titulo(activo)}</b>
          <small>{[subtitulo(activo), etapa?.nombre].filter(Boolean).join(' · ')}</small>
        </span>
      </Link>
    )
  }
  if (!etapa) return null
  return (
    <span className="tf-maquina">
      <Icono nombre={ICONO_ETAPA[etapa.codigo] ?? 'pieza'} tam={26} />
      <span>
        <b>{etapa.nombre}</b>
        <small>Máquina no indicada · en el área en general</small>
      </span>
    </span>
  )
}

function Contenido({ f }: { f: Falla }) {
  return (
    <>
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
    </>
  )
}

function LineaSeguimiento({ f }: { f: Falla }) {
  const atendido = f.atendido_en ? `${fechaCorta(f.atendido_en)} · ${f.atendido_por ?? ''}` : 'pendiente'
  const resuelto = f.resuelto_en ? `${fechaCorta(f.resuelto_en)} · en ${duracion(f.fecha, f.resuelto_en)}` : 'pendiente'
  return (
    <>
      <ol className="tf-linea" aria-label="Seguimiento">
        <li className="hecho"><b>Reportado</b> <span>{haceCuanto(f.fecha)} · {f.reportado_por ?? '—'}</span></li>
        <li className={f.atendido_en ? 'hecho' : ''}><b>Atendiendo</b> <span>{atendido}</span></li>
        <li className={f.resuelto_en ? 'hecho' : ''}><b>Resuelto</b> <span>{resuelto}</span></li>
      </ol>
      {f.solucion && (
        <p className="tf-solucion">
          <Icono nombre="llave" tam={16} /> <b>Solución:</b> {f.solucion}{f.resuelto_por ? ` (${f.resuelto_por})` : ''}
        </p>
      )}
    </>
  )
}

/** Quién reportó, con su número para llamarle o escribirle al instante. */
function Contacto({ f, activo }: { f: Falla; activo?: Activo }) {
  const quien = <span className="tf-quien"><Icono nombre="persona" tam={15} /> <b>{f.reportado_por ?? 'Sin nombre'}</b></span>
  if (!f.reportado_celular) return <span className="tf-contacto">{quien}<span className="muted">{f.reportado_email ?? ''}</span></span>
  const mensaje = `Hola ${f.reportado_por ?? ''}, sobre tu reporte de ${activo ? titulo(activo) : 'la máquina'}: `
  const numero = mostrarCelular(f.reportado_celular)
  return (
    <span className="tf-contacto">
      {quien}
      <a className="btn ghost chico" href={telHref(f.reportado_celular)} aria-label={`Llamar a ${f.reportado_por ?? 'quien reportó'}`}><Icono nombre="telefono" tam={15} /> {numero}</a>
      <a className="btn ghost chico wsp" href={enlaceWhatsapp(f.reportado_celular, mensaje)} target="_blank" rel="noreferrer">WhatsApp</a>
    </span>
  )
}

function Acciones({ f, ocupado, onCambiar, onResolver }: { f: Falla; ocupado: boolean; onCambiar: (c: CambioFalla) => void; onResolver: () => void }) {
  if (f.estado === 'resuelta') {
    return (
      <span className="tf-acciones">
        <button type="button" className="btn ghost chico" disabled={ocupado} onClick={() => onCambiar({ estado: 'abierta' })}>Reabrir</button>
      </span>
    )
  }
  return (
    <span className="tf-acciones">
      {f.estado === 'abierta' && (
        <button type="button" className="btn chico" disabled={ocupado} onClick={() => onCambiar({ estado: 'en_atencion' })}>Lo atiendo</button>
      )}
      <button type="button" className="btn chico verde" disabled={ocupado} onClick={onResolver}>
        <Icono nombre="check" tam={16} /> Resolver
      </button>
    </span>
  )
}

function Resolver({ f, onCerrar, onGuardar }: { f: Falla; onCerrar: () => void; onGuardar: (c: CambioFalla) => Promise<void> }) {
  const [solucion, setSolucion] = useState('')
  const [causa, setCausa] = useState(f.causa_raiz ?? '')
  const [horas, setHoras] = useState(() => (f.horas_parada == null ? '' : String(f.horas_parada)))
  const [error, setError] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)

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
    <Dialogo titulo="Cerrar el reporte" onCerrar={onCerrar}>
      <h2>Cerrar el reporte</h2>
      <p className="muted">{f.sintoma}</p>
      <label>
        <span className="label-fila">¿Qué se hizo para arreglarlo? <BotonDictar onTexto={(t) => setSolucion((x) => (x ? `${x} ${t}` : t))} /></span>
        <textarea rows={3} value={solucion} onChange={(e) => setSolucion(e.target.value)} placeholder="Ej.: se tensó la cadena y se lubricó la pista" />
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
    </Dialogo>
  )
}
