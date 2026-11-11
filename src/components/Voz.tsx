import { useCallback, useEffect, useRef, useState } from 'react'
import Icono from './Icono'
import { urlAudio } from '../lib/data'
import { segundosTexto } from '../lib/util'

const MAX_SEGUNDOS = 120
const BARRAS = 18

export interface NotaVoz {
  blob: Blob
  segundos: number
}

function tipoSoportado(): string {
  const tipos = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus']
  if (typeof MediaRecorder === 'undefined') return ''
  return tipos.find((t) => MediaRecorder.isTypeSupported?.(t)) ?? ''
}

const puedeGrabar = () =>
  typeof window !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined'

/**
 * Grabador de notas de voz: un toque para grabar, otro para terminar.
 * Muestra barras que se mueven con la voz para que se note que está escuchando.
 */
export function GrabadorVoz({ nota, onCambio }: { nota: NotaVoz | null; onCambio: (n: NotaVoz | null) => void }) {
  const [estado, setEstado] = useState<'listo' | 'grabando' | 'error'>('listo')
  const [error, setError] = useState<string | null>(null)
  const [seg, setSeg] = useState(0)
  const [niveles, setNiveles] = useState<number[]>(() => Array(BARRAS).fill(0.08))
  const [urlPrevia, setUrlPrevia] = useState<string | null>(null)
  const rec = useRef<MediaRecorder | null>(null)
  const flujo = useRef<MediaStream | null>(null)
  const ctx = useRef<AudioContext | null>(null)
  const cuadro = useRef<number>(0)
  const inicio = useRef(0)

  useEffect(() => {
    if (!nota) {
      setUrlPrevia(null)
      return
    }
    const u = URL.createObjectURL(nota.blob)
    setUrlPrevia(u)
    return () => URL.revokeObjectURL(u)
  }, [nota])

  const limpiar = useCallback(() => {
    cancelAnimationFrame(cuadro.current)
    flujo.current?.getTracks().forEach((t) => t.stop())
    ctx.current?.close().catch(() => undefined)
    flujo.current = null
    ctx.current = null
  }, [])

  useEffect(() => () => limpiar(), [limpiar])

  const detener = useCallback(() => {
    if (rec.current?.state === 'recording') rec.current.stop()
  }, [])

  async function grabar() {
    setError(null)
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
      flujo.current = s
      const tipo = tipoSoportado()
      const r = tipo ? new MediaRecorder(s, { mimeType: tipo, audioBitsPerSecond: 32000 }) : new MediaRecorder(s)
      const trozos: Blob[] = []
      r.ondataavailable = (e) => e.data.size && trozos.push(e.data)
      r.onstop = () => {
        const segundos = Math.max(1, Math.round((performance.now() - inicio.current) / 1000))
        limpiar()
        setEstado('listo')
        setNiveles(Array(BARRAS).fill(0.08))
        onCambio({ blob: new Blob(trozos, { type: r.mimeType || tipo || 'audio/webm' }), segundos })
      }
      rec.current = r
      r.start(500)
      inicio.current = performance.now()
      setSeg(0)
      setEstado('grabando')

      // barras que siguen el volumen de la voz
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      const ac = new AC()
      ctx.current = ac
      const an = ac.createAnalyser()
      an.fftSize = 64
      ac.createMediaStreamSource(s).connect(an)
      const datos = new Uint8Array(an.frequencyBinCount)
      let ultimo = 0
      const pintar = (t: number) => {
        cuadro.current = requestAnimationFrame(pintar)
        if (t - ultimo < 60) return
        ultimo = t
        an.getByteFrequencyData(datos)
        setNiveles(Array.from({ length: BARRAS }, (_, i) => Math.max(0.08, datos[Math.min(datos.length - 1, i + 1)] / 255)))
        const transcurrido = (performance.now() - inicio.current) / 1000
        setSeg(transcurrido)
        if (transcurrido >= MAX_SEGUNDOS) detener()
      }
      cuadro.current = requestAnimationFrame(pintar)
    } catch (e) {
      limpiar()
      setEstado('error')
      const n = (e as DOMException).name
      setError(
        n === 'NotAllowedError'
          ? 'El celular no dio permiso para usar el micrófono. Actívalo en la configuración del navegador.'
          : 'No se pudo usar el micrófono en este equipo.',
      )
    }
  }

  if (!puedeGrabar()) return <p className="muted nota">Este navegador no permite grabar audio. Escribe o marca lo que notaste.</p>

  if (nota && urlPrevia) {
    return (
      <div className="voz-lista">
        <span className="voz-ok"><Icono nombre="check" tam={18} /> Nota de voz lista ({segundosTexto(nota.segundos)})</span>
        <audio src={urlPrevia} controls preload="metadata" />
        <button type="button" className="btn ghost chico" onClick={() => onCambio(null)}>
          <Icono nombre="basura" tam={16} /> Borrar y grabar otra
        </button>
      </div>
    )
  }

  return (
    <div className={`grabador ${estado === 'grabando' ? 'grabando' : ''}`}>
      <button
        type="button"
        className="btn-micro"
        onClick={estado === 'grabando' ? detener : grabar}
        aria-label={estado === 'grabando' ? 'Terminar de grabar' : 'Grabar nota de voz'}
      >
        <span className="onda" aria-hidden="true" />
        <Icono nombre={estado === 'grabando' ? 'pausa' : 'micro'} tam={30} />
      </button>
      <div className="grabador-txt">
        {estado === 'grabando' ? (
          <>
            <b>Grabando… {segundosTexto(seg)}</b>
            <span className="barras-voz" aria-hidden="true">
              {niveles.map((n, i) => <i key={i} style={{ transform: `scaleY(${n})` }} />)}
            </span>
            <small>Toca otra vez para terminar (máx. 2 min)</small>
          </>
        ) : (
          <>
            <b>Grabar nota de voz</b>
            <small>Cuenta qué pasó con tus palabras, sin escribir.</small>
          </>
        )}
        {error && <span className="alerta chica">{error}</span>}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Dictado: convierte la voz en texto (Chrome y Android; si no hay soporte no aparece)
// ---------------------------------------------------------------------------
interface Reconocedor {
  lang: string
  continuous: boolean
  interimResults: boolean
  start: () => void
  stop: () => void
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null
  onend: (() => void) | null
  onerror: (() => void) | null
}

function crearReconocedor(): Reconocedor | null {
  const w = window as unknown as { SpeechRecognition?: new () => Reconocedor; webkitSpeechRecognition?: new () => Reconocedor }
  const C = w.SpeechRecognition ?? w.webkitSpeechRecognition
  return C ? new C() : null
}

export function BotonDictar({ onTexto }: { onTexto: (t: string) => void }) {
  const [escuchando, setEscuchando] = useState(false)
  const r = useRef<Reconocedor | null>(null)
  const [soportado] = useState(() => typeof window !== 'undefined' && !!crearReconocedor())

  useEffect(() => () => r.current?.stop(), [])

  if (!soportado) return null

  function alternar() {
    if (escuchando) {
      r.current?.stop()
      return
    }
    const rc = crearReconocedor()
    if (!rc) return
    rc.lang = 'es-PE'
    rc.continuous = true
    rc.interimResults = false
    rc.onresult = (e) => {
      let t = ''
      for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) t += e.results[i][0].transcript
      if (t.trim()) onTexto(t.trim())
    }
    rc.onend = () => setEscuchando(false)
    rc.onerror = () => setEscuchando(false)
    r.current = rc
    rc.start()
    setEscuchando(true)
  }

  return (
    <button type="button" className={`btn ghost chico dictar ${escuchando ? 'activo' : ''}`} onClick={alternar}>
      <Icono nombre="micro" tam={16} /> {escuchando ? 'Escuchando… toca para parar' : 'Dictar (voz a texto)'}
    </button>
  )
}

// ---------------------------------------------------------------------------
// Reproducir una nota de voz guardada
// ---------------------------------------------------------------------------
export function NotaGuardada({ ruta, segundos }: { ruta: string; segundos: number | null }) {
  const [url, setUrl] = useState<string | null>(null)
  const [estado, setEstado] = useState<'inicial' | 'cargando' | 'error'>('inicial')
  const audio = useRef<HTMLAudioElement>(null)

  // se reproduce apenas carga, porque la persona tocó "Escuchar"
  useEffect(() => {
    if (url) audio.current?.play().catch(() => undefined)
  }, [url])

  async function cargar() {
    setEstado('cargando')
    const u = await urlAudio(ruta).catch(() => null)
    if (u) setUrl(u)
    else setEstado('error')
  }

  if (url) return <audio ref={audio} className="nota-audio" src={url} controls preload="auto" />
  return (
    <button type="button" className="btn-nota" onClick={cargar} disabled={estado === 'cargando'}>
      <span className="play"><Icono nombre="play" tam={14} /></span>
      {estado === 'error' ? 'No se pudo cargar el audio' : estado === 'cargando' ? 'Cargando…' : `Escuchar nota de voz${segundos ? ` (${segundosTexto(segundos)})` : ''}`}
      <span className="mini-onda" aria-hidden="true"><i /><i /><i /><i /><i /></span>
    </button>
  )
}
