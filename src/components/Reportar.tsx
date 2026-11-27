import { useState } from 'react'
import Dialogo from './Dialogo'
import Icono from './Icono'
import { BotonDictar, GrabadorVoz, type NotaVoz } from './Voz'
import { useCatalogo } from '../lib/contexto'
import { registrarFalla, semaforoDe, subirAudio } from '../lib/data'
import { SINTOMAS, subtitulo, titulo } from '../lib/util'
import type { Activo, EstadoActivo, Etapa, Falla, Perfil, Sistema } from '../lib/types'

/** Ventana de reporte, desde la ficha de una máquina. */
export default function Reportar({ activo, onCerrar, onListo }: { activo: Activo; onCerrar: () => void; onListo: (f: Falla) => void }) {
  const { etapaDeActivo } = useCatalogo()
  const etapa = etapaDeActivo(activo)
  return (
    <Dialogo titulo={`Reportar una falla en ${titulo(activo)}`} onCerrar={onCerrar}>
      {etapa && <FormReporte etapa={etapa} activoFijo={activo} onCancelar={onCerrar} onListo={onListo} onTerminar={onCerrar} />}
    </Dialogo>
  )
}

/** Lo que se va llenando en el formulario. */
interface Datos {
  activoId: number | ''
  sintomas: string[]
  texto: string
  nota: NotaVoz | null
  parada: boolean | null
  horas: string
  accion: string
  causa: string
}
type Cambiar = <K extends keyof Datos>(campo: K, valor: Datos[K]) => void

const PASOS = [1, 2, 3]
const nombreMaquina = (a: Activo) => `${titulo(a)}${subtitulo(a) ? ` · ${subtitulo(a)}` : ''}`

/**
 * Reporte en pocos pasos, pensado para el celular. Basta con el área; la máquina es opcional.
 * 1) qué pasó (nota de voz, marcar, escribir o dictar) · 2) ¿se paró? · 3) qué se hizo (solo encargados y jefe).
 * Quién reportó (nombre, celular, correo) se guarda solo.
 */
export function FormReporte({
  etapa,
  activoFijo,
  onCancelar,
  onListo,
  onTerminar,
  textoOtra,
  onOtra,
}: {
  etapa: Etapa
  /** si se reporta desde la ficha de una máquina */
  activoFijo?: Activo
  onCancelar: () => void
  onListo: (f: Falla) => void
  onTerminar: () => void
  textoOtra?: string
  onOtra?: () => void
}) {
  const { perfil, esTrabajador, actualizarLocal, sistemasDe, activosDe } = useCatalogo()
  const [d, setD] = useState<Datos>({ activoId: activoFijo?.id ?? '', sintomas: [], texto: '', nota: null, parada: null, horas: '', accion: '', causa: '' })
  const cambiar: Cambiar = (campo, valor) => setD((x) => ({ ...x, [campo]: valor }))
  const [paso, setPaso] = useState(1)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [hecho, setHecho] = useState(false)
  /** el audio no subió: se puede reintentar o mandar solo lo escrito */
  const [audioFallo, setAudioFallo] = useState(false)
  const [sinAudio, setSinAudio] = useState(false)

  const grupos = activoFijo ? [] : gruposDeMaquinas(etapa, sistemasDe, activosDe)
  const activo = activoFijo ?? grupos.flatMap((g) => g.maquinas).find((a) => a.id === d.activoId)
  const totalPasos = esTrabajador ? 2 : 3
  const donde = activo ? nombreMaquina(activo) : etapa.nombre

  async function enviar(soloTexto = false) {
    setEnviando(true)
    setError(null)
    try {
      const f = await guardarReporte(d, etapa, activo, perfil, soloTexto)
      setSinAudio(soloTexto)
      // el semáforo de la máquina (si se eligió) lo actualiza la base de datos según los reportes abiertos
      if (activo) {
        const estado = await semaforoDe(activo.id).catch((): EstadoActivo => (d.parada ? 'fuera_de_servicio' : 'observado'))
        actualizarLocal(activo.id, { estado })
      }
      onListo(f)
      setHecho(true)
    } catch (er) {
      setAudioFallo(er instanceof ErrorAudio)
      setError((er as Error).message)
    } finally {
      setEnviando(false)
    }
  }

  if (hecho) {
    return <Exito etapa={etapa} sinAudio={sinAudio} conMaquina={!!activo} parada={!!d.parada} onTerminar={onTerminar} onOtra={onOtra} textoOtra={textoOtra} />
  }

  return (
    <>
      <p className="muted">Reportar una falla en</p>
      <h2>{activoFijo ? nombreMaquina(activoFijo) : etapa.nombre}</h2>
      <div className="progreso" aria-label={`Paso ${paso} de ${totalPasos}`}>
        {PASOS.slice(0, totalPasos).map((n) => <span key={n} className={n <= paso ? 'lleno' : ''} />)}
      </div>

      {paso === 1 && <PasoQuePaso d={d} cambiar={cambiar} grupos={grupos} />}
      {paso === 2 && <PasoParada d={d} cambiar={cambiar} conMaquina={!!activo} pideHoras={!esTrabajador} resumen={esTrabajador ? donde : null} />}
      {paso === 3 && <PasoAccion d={d} cambiar={cambiar} donde={donde} />}

      {error && <div className="alerta">{error}</div>}
      {audioFallo && error && !enviando && <SinAudio puede={tieneTexto(d)} onEnviar={() => enviar(true)} onEscribir={() => { setError(null); setAudioFallo(false); setPaso(1) }} />}

      <BotonesPaso
        paso={paso}
        total={totalPasos}
        puedeSeguir={paso === 1 ? tieneAlgo(d) : paso !== 2 || d.parada !== null}
        enviando={enviando}
        conNota={!!d.nota}
        reintentar={!!error}
        conAudioFallido={audioFallo}
        onAtras={() => (paso > 1 ? setPaso(paso - 1) : onCancelar())}
        onSiguiente={() => setPaso(paso + 1)}
        onEnviar={enviar}
      />
    </>
  )
}

function gruposDeMaquinas(etapa: Etapa, sistemasDe: (id: number) => Sistema[], activosDe: (id: number) => Activo[]) {
  return sistemasDe(etapa.id)
    .map((s) => ({ s, maquinas: activosDe(s.id).filter((a) => a.clasificacion === 'equipo') }))
    .filter((g) => g.maquinas.length)
}

const tieneTexto = (d: Datos) => d.sintomas.length > 0 || d.texto.trim().length > 0
const tieneAlgo = (d: Datos) => tieneTexto(d) || !!d.nota

/** La nota de voz no se pudo subir (para ofrecer mandar solo lo escrito). */
class ErrorAudio extends Error {}

async function subirNota(d: Datos, perfil: Perfil | null, soloTexto: boolean) {
  if (soloTexto || !d.nota || !perfil) return null
  try {
    return await subirAudio(d.nota.blob, perfil.user_id)
  } catch (e) {
    throw new ErrorAudio((e as Error).message)
  }
}

/** Si el audio falló: reintentar (botón de abajo) o mandar solo lo escrito o marcado. */
function SinAudio({ puede, onEnviar, onEscribir }: { puede: boolean; onEnviar: () => void; onEscribir: () => void }) {
  return (
    <div className="sin-audio">
      {puede ? (
        <>
          <span>¿Apurado? Puedes mandar ahora lo que escribiste o marcaste, sin el audio.</span>
          <button type="button" className="btn ghost" onClick={onEnviar}>Enviar solo el texto</button>
        </>
      ) : (
        <>
          <span>Para mandarlo sin audio, escribe o marca qué pasó.</span>
          <button type="button" className="btn ghost" onClick={onEscribir}>Escribir qué pasó</button>
        </>
      )}
    </div>
  )
}

async function guardarReporte(d: Datos, etapa: Etapa, activo: Activo | undefined, perfil: Perfil | null, soloTexto: boolean) {
  const audio_path = await subirNota(d, perfil, soloTexto)
  const descripcion = d.sintomas.join('; ')
  return registrarFalla(
    {
      etapa_id: etapa.id,
      activo_id: activo?.id ?? null,
      sintoma: descripcion || (audio_path ? 'Nota de voz' : d.texto.trim().slice(0, 80)),
      detalle: d.texto.trim() || null,
      causa_raiz: d.causa.trim() || null,
      accion: d.accion.trim() || null,
      maquina_parada: !!d.parada,
      horas_parada: d.parada && d.horas ? Number(d.horas) : null,
      audio_path,
      audio_segundos: audio_path ? (d.nota?.segundos ?? null) : null,
    },
    perfil,
  )
}

function PasoQuePaso({ d, cambiar, grupos }: { d: Datos; cambiar: Cambiar; grupos: { s: Sistema; maquinas: Activo[] }[] }) {
  const alternar = (s: string) => cambiar('sintomas', d.sintomas.includes(s) ? d.sintomas.filter((y) => y !== s) : [...d.sintomas, s])
  return (
    <fieldset className="paso-anim">
      <legend>1. ¿Qué pasó?</legend>
      <p className="voz-principal"><Icono nombre="micro" tam={18} /> <b>Lo principal es tu nota de voz:</b> graba y cuenta qué pasó, sin escribir.</p>
      <GrabadorVoz nota={d.nota} onCambio={(n) => cambiar('nota', n)} />
      {grupos.length > 0 && (
        <label className="maquina-opcional">
          ¿Sabes en qué máquina? <small className="muted">Opcional: si no, déjalo así.</small>
          <select value={d.activoId} onChange={(e) => cambiar('activoId', e.target.value ? Number(e.target.value) : '')}>
            <option value="">No sé / es en el área en general</option>
            {grupos.map(({ s, maquinas }) => (
              <optgroup key={s.id} label={s.nombre}>
                {maquinas.map((a) => <option key={a.id} value={a.id}>{nombreMaquina(a)}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
      )}
      <p className="separador-o"><span>o marca lo que notaste</span></p>
      <div className="opciones">
        {SINTOMAS.map((s) => (
          <button key={s} type="button" className={`opcion ${d.sintomas.includes(s) ? 'sel' : ''}`} aria-pressed={d.sintomas.includes(s)} onClick={() => alternar(s)}>
            {s}
          </button>
        ))}
      </div>
      <label>
        <span className="label-fila">Cuéntalo con tus palabras (opcional) <BotonDictar onTexto={(t) => cambiar('texto', d.texto ? `${d.texto} ${t}` : t)} /></span>
        <textarea rows={2} value={d.texto} onChange={(e) => cambiar('texto', e.target.value)} placeholder="Ej.: el tornillo de la poza 3 hace ruido y la cadena golpea la guarda" />
      </label>
    </fieldset>
  )
}

function PasoParada({ d, cambiar, conMaquina, pideHoras, resumen }: { d: Datos; cambiar: Cambiar; conMaquina: boolean; pideHoras: boolean; resumen: string | null }) {
  return (
    <fieldset className="paso-anim">
      <legend>2. {conMaquina ? '¿La máquina se paró?' : '¿Se paró alguna máquina?'}</legend>
      <div className="opciones dos">
        <button type="button" className={`opcion grande ${d.parada === true ? 'sel rojo' : ''}`} aria-pressed={d.parada === true} onClick={() => cambiar('parada', true)}>
          Sí, se paró
        </button>
        <button type="button" className={`opcion grande ${d.parada === false ? 'sel' : ''}`} aria-pressed={d.parada === false} onClick={() => cambiar('parada', false)}>
          No, sigue trabajando
        </button>
      </div>
      {d.parada && pideHoras && (
        <label>¿Cuántas horas estuvo parada? (aproximado)
          <input type="number" min="0" step="0.5" inputMode="decimal" value={d.horas} onChange={(e) => cambiar('horas', e.target.value)} />
        </label>
      )}
      {resumen && d.parada !== null && <Resumen d={d} donde={resumen} />}
    </fieldset>
  )
}

function PasoAccion({ d, cambiar, donde }: { d: Datos; cambiar: Cambiar; donde: string }) {
  return (
    <fieldset className="paso-anim">
      <legend>3. ¿Qué se hizo? <small>Opcional</small></legend>
      <label>Lo que hiciste o pediste<textarea rows={2} value={d.accion} onChange={(e) => cambiar('accion', e.target.value)} placeholder="Ej.: paré y bloqueé el equipo, avisé a mantenimiento" /></label>
      <label>¿Por qué crees que pasó?<textarea rows={2} value={d.causa} onChange={(e) => cambiar('causa', e.target.value)} placeholder="Ej.: llegó camaroncillo y se atoró" /></label>
      <Resumen d={d} donde={donde} />
    </fieldset>
  )
}

function BotonesPaso(p: {
  paso: number
  total: number
  puedeSeguir: boolean
  enviando: boolean
  conNota: boolean
  reintentar: boolean
  conAudioFallido: boolean
  onAtras: () => void
  onSiguiente: () => void
  onEnviar: () => void
}) {
  const ultimo = p.paso >= p.total
  const textoEnviar = p.enviando ? (p.conNota ? 'Subiendo nota de voz…' : 'Enviando…') : p.reintentar ? (p.conAudioFallido ? 'Reintentar con audio' : 'Reintentar envío') : 'Enviar reporte'
  return (
    <div className="modal-acciones">
      <button type="button" className="btn ghost" onClick={p.onAtras}>{p.paso > 1 ? 'Atrás' : 'Cancelar'}</button>
      {ultimo ? (
        <button type="button" className="btn grande peligro" disabled={p.enviando || !p.puedeSeguir} onClick={() => p.onEnviar()}>{textoEnviar}</button>
      ) : (
        <button type="button" className="btn grande" disabled={!p.puedeSeguir} onClick={p.onSiguiente}>Siguiente</button>
      )}
    </div>
  )
}

function Exito({ etapa, sinAudio, conMaquina, parada, onTerminar, onOtra, textoOtra }: { etapa: Etapa; sinAudio: boolean; conMaquina: boolean; parada: boolean; onTerminar: () => void; onOtra?: () => void; textoOtra?: string }) {
  return (
    <div className="exito">
      <div className="check-animado" aria-hidden="true"><Icono nombre="check" tam={48} /></div>
      <h2>¡Gracias! Reporte enviado</h2>
      <p>
        El encargado de <b>{etapa.nombre}</b> y el jefe ya pueden verlo.
        {conMaquina && <> La máquina quedó marcada como <b>{parada ? 'inoperativa' : 'en observación'}</b>.</>}
      </p>
      {sinAudio && <p className="muted">Se envió sin la nota de voz. El encargado verá tu nombre y celular por si necesita más detalle.</p>}
      <div className="modal-acciones centro-acciones">
        {onOtra && <button type="button" className="btn ghost" onClick={onOtra}>{textoOtra ?? 'Reportar otra'}</button>}
        <button type="button" className="btn grande" onClick={onTerminar}>Listo</button>
      </div>
    </div>
  )
}

function Resumen({ d, donde }: { d: Datos; donde: string }) {
  const partes = [d.sintomas.join('; '), d.texto.trim() && `“${d.texto.trim()}”`, d.nota && 'con nota de voz'].filter(Boolean)
  const parada = d.parada ? `Se paró${d.horas ? ` ${d.horas} h` : ''}.` : 'Sigue trabajando.'
  return (
    <div className="resumen-rep">
      <b>Vas a enviar</b> ({donde}): {partes.join(' · ')}. {parada}
    </div>
  )
}
