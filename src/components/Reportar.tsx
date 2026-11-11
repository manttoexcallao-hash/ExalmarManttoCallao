import { useEffect, useState } from 'react'
import Icono from './Icono'
import { BotonDictar, GrabadorVoz, type NotaVoz } from './Voz'
import { useCatalogo } from '../lib/contexto'
import { registrarFalla, semaforoDe, subirAudio } from '../lib/data'
import { SINTOMAS, subtitulo, titulo } from '../lib/util'
import type { Activo, EstadoActivo, Falla } from '../lib/types'

/** Ventana de reporte, desde la ficha de una máquina. */
export default function Reportar({ activo, onCerrar, onListo }: { activo: Activo; onCerrar: () => void; onListo: (f: Falla) => void }) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onCerrar])

  return (
    <div className="modal-fondo" role="presentation" onClick={onCerrar}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="rep-titulo" onClick={(e) => e.stopPropagation()}>
        <FormReporte activo={activo} onCancelar={onCerrar} onListo={onListo} onTerminar={onCerrar} />
      </div>
    </div>
  )
}

/**
 * Reporte en pocos pasos, pensado para el celular:
 * 1) qué pasó (marcar, escribir, dictar o grabar nota de voz) · 2) ¿se paró? · 3) qué se hizo (solo encargados y jefe).
 * Quién reportó (nombre, celular, correo) se guarda solo.
 */
export function FormReporte({
  activo,
  onCancelar,
  onListo,
  onTerminar,
  textoOtra,
  onOtra,
}: {
  activo: Activo
  onCancelar: () => void
  onListo: (f: Falla) => void
  onTerminar: () => void
  textoOtra?: string
  onOtra?: () => void
}) {
  const { perfil, esTrabajador, actualizarLocal, etapaDeActivo } = useCatalogo()
  const totalPasos = esTrabajador ? 2 : 3
  const [paso, setPaso] = useState(1)
  const [sintomas, setSintomas] = useState<string[]>([])
  const [texto, setTexto] = useState('')
  const [nota, setNota] = useState<NotaVoz | null>(null)
  const [parada, setParada] = useState<boolean | null>(null)
  const [horas, setHoras] = useState('')
  const [accion, setAccion] = useState('')
  const [causa, setCausa] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [hecho, setHecho] = useState(false)

  const descripcion = sintomas.join('; ')
  const tieneAlgo = sintomas.length > 0 || texto.trim().length > 0 || !!nota
  const puedeSeguir = paso === 1 ? tieneAlgo : paso === 2 ? parada !== null : true
  const area = etapaDeActivo(activo)

  function alternar(s: string) {
    setSintomas((x) => (x.includes(s) ? x.filter((y) => y !== s) : [...x, s]))
  }

  async function enviar() {
    setEnviando(true)
    setError(null)
    try {
      const audio_path = nota && perfil ? await subirAudio(nota.blob, perfil.user_id) : null
      const f = await registrarFalla(
        {
          activo_id: activo.id,
          sintoma: descripcion || (nota ? 'Nota de voz' : texto.trim().slice(0, 80)),
          detalle: texto.trim() || null,
          causa_raiz: causa.trim() || null,
          accion: accion.trim() || null,
          maquina_parada: !!parada,
          horas_parada: parada && horas ? Number(horas) : null,
          audio_path,
          audio_segundos: nota?.segundos ?? null,
        },
        perfil,
      )
      // el semáforo de la máquina lo actualiza la base de datos según los reportes abiertos
      const estado: EstadoActivo = await semaforoDe(activo.id).catch((): EstadoActivo => (parada ? 'fuera_de_servicio' : 'observado'))
      actualizarLocal(activo.id, { estado })
      onListo(f)
      setHecho(true)
    } catch (er) {
      setError((er as Error).message)
    } finally {
      setEnviando(false)
    }
  }

  if (hecho) {
    return (
      <div className="exito">
        <div className="check-animado" aria-hidden="true"><Icono nombre="check" tam={48} /></div>
        <h2>¡Gracias! Reporte enviado</h2>
        <p>
          {area ? <>El encargado de <b>{area.nombre}</b> y el jefe ya pueden verlo. </> : null}
          La máquina quedó marcada como <b>{parada ? 'malograda' : 'en observación'}</b>.
        </p>
        <div className="modal-acciones centro-acciones">
          {onOtra && <button type="button" className="btn ghost" onClick={onOtra}>{textoOtra ?? 'Reportar otra'}</button>}
          <button type="button" className="btn grande" onClick={onTerminar}>Listo</button>
        </div>
      </div>
    )
  }

  return (
    <>
      <p className="muted">Reportar una falla en</p>
      <h2 id="rep-titulo">{titulo(activo)}{subtitulo(activo) ? ` · ${subtitulo(activo)}` : ''}</h2>
      <div className="progreso" aria-label={`Paso ${paso} de ${totalPasos}`}>
        {Array.from({ length: totalPasos }, (_, i) => <span key={i} className={i < paso ? 'lleno' : ''} />)}
      </div>

      {paso === 1 && (
        <fieldset className="paso-anim">
          <legend>1. ¿Qué pasó?</legend>
          <GrabadorVoz nota={nota} onCambio={setNota} />
          <p className="separador-o"><span>o marca lo que notaste</span></p>
          <div className="opciones">
            {SINTOMAS.map((s) => (
              <button key={s} type="button" className={`opcion ${sintomas.includes(s) ? 'sel' : ''}`} aria-pressed={sintomas.includes(s)} onClick={() => alternar(s)}>
                {s}
              </button>
            ))}
          </div>
          <label>
            <span className="label-fila">Cuéntalo con tus palabras (opcional) <BotonDictar onTexto={(t) => setTexto((x) => (x ? `${x} ${t}` : t))} /></span>
            <textarea rows={2} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Ej.: el tornillo de la poza 3 hace ruido y la cadena golpea la guarda" />
          </label>
        </fieldset>
      )}

      {paso === 2 && (
        <fieldset className="paso-anim">
          <legend>2. ¿La máquina se paró?</legend>
          <div className="opciones dos">
            <button type="button" className={`opcion grande ${parada === true ? 'sel rojo' : ''}`} aria-pressed={parada === true} onClick={() => setParada(true)}>
              Sí, se paró
            </button>
            <button type="button" className={`opcion grande ${parada === false ? 'sel' : ''}`} aria-pressed={parada === false} onClick={() => setParada(false)}>
              No, sigue trabajando
            </button>
          </div>
          {parada && !esTrabajador && (
            <label>¿Cuántas horas estuvo parada? (aproximado)
              <input type="number" min="0" step="0.5" inputMode="decimal" value={horas} onChange={(e) => setHoras(e.target.value)} />
            </label>
          )}
          {esTrabajador && parada !== null && <Resumen descripcion={descripcion} texto={texto} nota={nota} parada={parada} horas={horas} />}
        </fieldset>
      )}

      {paso === 3 && (
        <fieldset className="paso-anim">
          <legend>3. ¿Qué se hizo? <small>Opcional</small></legend>
          <label>Lo que hiciste o pediste<textarea rows={2} value={accion} onChange={(e) => setAccion(e.target.value)} placeholder="Ej.: paré y bloqueé el equipo, avisé a mantenimiento" /></label>
          <label>¿Por qué crees que pasó?<textarea rows={2} value={causa} onChange={(e) => setCausa(e.target.value)} placeholder="Ej.: llegó camaroncillo y se atoró" /></label>
          <Resumen descripcion={descripcion} texto={texto} nota={nota} parada={!!parada} horas={horas} />
        </fieldset>
      )}

      {error && <div className="alerta">{error}</div>}

      <div className="modal-acciones">
        {paso > 1 ? (
          <button type="button" className="btn ghost" onClick={() => setPaso(paso - 1)}>Atrás</button>
        ) : (
          <button type="button" className="btn ghost" onClick={onCancelar}>Cancelar</button>
        )}
        {paso < totalPasos ? (
          <button type="button" className="btn grande" disabled={!puedeSeguir} onClick={() => setPaso(paso + 1)}>Siguiente</button>
        ) : (
          <button type="button" className="btn grande peligro" disabled={enviando || !puedeSeguir} onClick={enviar}>
            {enviando ? (nota ? 'Subiendo nota de voz…' : 'Enviando…') : 'Enviar reporte'}
          </button>
        )}
      </div>
    </>
  )
}

function Resumen({ descripcion, texto, nota, parada, horas }: { descripcion: string; texto: string; nota: NotaVoz | null; parada: boolean; horas: string }) {
  const partes = [descripcion, texto.trim() && `“${texto.trim()}”`, nota && 'con nota de voz'].filter(Boolean)
  return (
    <div className="resumen-rep">
      <b>Vas a enviar:</b> {partes.join(' · ')}. {parada ? `La máquina se paró${horas ? ` ${horas} h` : ''}.` : 'La máquina sigue trabajando.'}
    </div>
  )
}
