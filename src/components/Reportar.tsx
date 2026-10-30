import { useEffect, useState } from 'react'
import Icono from './Icono'
import { useCatalogo } from '../lib/contexto'
import { registrarFalla } from '../lib/data'
import { SINTOMAS, subtitulo, titulo } from '../lib/util'
import type { Activo, Falla } from '../lib/types'

/** Reporte de problema en 3 pasos, pensado para usarse rápido desde el celular. */
export default function Reportar({ activo, onCerrar, onListo }: { activo: Activo; onCerrar: () => void; onListo: (f: Falla) => void }) {
  const { perfil, editarActivo } = useCatalogo()
  const [paso, setPaso] = useState(1)
  const [sintomas, setSintomas] = useState<string[]>([])
  const [otro, setOtro] = useState('')
  const [parada, setParada] = useState<boolean | null>(null)
  const [horas, setHoras] = useState('')
  const [accion, setAccion] = useState('')
  const [causa, setCausa] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [hecho, setHecho] = useState(false)

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onCerrar])

  const descripcion = [...sintomas, otro.trim()].filter(Boolean).join('; ')
  const puedeSeguir = paso === 1 ? descripcion.length > 0 : paso === 2 ? parada !== null : true

  function alternar(s: string) {
    setSintomas((x) => (x.includes(s) ? x.filter((y) => y !== s) : [...x, s]))
  }

  async function enviar() {
    setEnviando(true)
    setError(null)
    try {
      const f = await registrarFalla({
        activo_id: activo.id,
        sintoma: descripcion,
        causa_raiz: causa.trim() || null,
        accion: accion.trim() || null,
        maquina_parada: !!parada,
        horas_parada: parada && horas ? Number(horas) : null,
        reportado_por: perfil?.nombre ?? perfil?.email ?? null,
      })
      // el semáforo se actualiza solo según lo reportado
      await editarActivo(activo.id, { estado: parada ? 'fuera_de_servicio' : 'observado' }).catch(() => undefined)
      onListo(f)
      setHecho(true)
    } catch (er) {
      setError((er as Error).message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="modal-fondo" role="presentation" onClick={onCerrar}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="rep-titulo" onClick={(e) => e.stopPropagation()}>
        {hecho ? (
          <div className="exito">
            <Icono nombre="check" tam={48} />
            <h2>¡Gracias! Reporte enviado</h2>
            <p>El jefe de planta ya puede verlo. La máquina quedó marcada como <b>{parada ? 'malograda' : 'en observación'}</b>.</p>
            <button type="button" className="btn grande" onClick={onCerrar}>Listo</button>
          </div>
        ) : (
          <>
            <p className="muted">Reportar un problema en</p>
            <h2 id="rep-titulo">{titulo(activo)}{subtitulo(activo) ? ` · ${subtitulo(activo)}` : ''}</h2>
            <div className="progreso" aria-label={`Paso ${paso} de 3`}>
              {[1, 2, 3].map((n) => <span key={n} className={n <= paso ? 'lleno' : ''} />)}
            </div>

            {paso === 1 && (
              <fieldset>
                <legend>1. ¿Qué notaste? <small>Puedes marcar varias</small></legend>
                <div className="opciones">
                  {SINTOMAS.map((s) => (
                    <button key={s} type="button" className={`opcion ${sintomas.includes(s) ? 'sel' : ''}`} aria-pressed={sintomas.includes(s)} onClick={() => alternar(s)}>
                      {s}
                    </button>
                  ))}
                </div>
                <label>Otra cosa (opcional)<input value={otro} onChange={(e) => setOtro(e.target.value)} placeholder="Cuéntalo con tus palabras" /></label>
              </fieldset>
            )}

            {paso === 2 && (
              <fieldset>
                <legend>2. ¿La máquina se paró?</legend>
                <div className="opciones dos">
                  <button type="button" className={`opcion grande ${parada === true ? 'sel rojo' : ''}`} aria-pressed={parada === true} onClick={() => setParada(true)}>
                    Sí, se paró
                  </button>
                  <button type="button" className={`opcion grande ${parada === false ? 'sel' : ''}`} aria-pressed={parada === false} onClick={() => setParada(false)}>
                    No, sigue trabajando
                  </button>
                </div>
                {parada && (
                  <label>¿Cuántas horas estuvo parada? (aproximado)
                    <input type="number" min="0" step="0.5" inputMode="decimal" value={horas} onChange={(e) => setHoras(e.target.value)} />
                  </label>
                )}
              </fieldset>
            )}

            {paso === 3 && (
              <fieldset>
                <legend>3. ¿Qué hiciste? <small>Opcional</small></legend>
                <label>Lo que hiciste o pediste<textarea rows={2} value={accion} onChange={(e) => setAccion(e.target.value)} placeholder="Ej.: avisé a mantenimiento y apagué la máquina" /></label>
                <label>¿Por qué crees que pasó?<textarea rows={2} value={causa} onChange={(e) => setCausa(e.target.value)} placeholder="Ej.: rodamiento gastado" /></label>
                <div className="resumen-rep">
                  <b>Vas a enviar:</b> {descripcion}. {parada ? `La máquina se paró${horas ? ` ${horas} h` : ''}.` : 'La máquina sigue trabajando.'}
                </div>
              </fieldset>
            )}

            {error && <div className="alerta">{error}</div>}

            <div className="modal-acciones">
              {paso > 1 ? (
                <button type="button" className="btn ghost" onClick={() => setPaso(paso - 1)}>Atrás</button>
              ) : (
                <button type="button" className="btn ghost" onClick={onCerrar}>Cancelar</button>
              )}
              {paso < 3 ? (
                <button type="button" className="btn grande" disabled={!puedeSeguir} onClick={() => setPaso(paso + 1)}>Siguiente</button>
              ) : (
                <button type="button" className="btn grande peligro" disabled={enviando} onClick={enviar}>{enviando ? 'Enviando…' : 'Enviar reporte'}</button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
