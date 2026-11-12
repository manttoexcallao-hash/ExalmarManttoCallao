import { useState, type FormEvent } from 'react'
import Icono from './Icono'
import { BotonDictar } from './Voz'
import { useCatalogo } from '../lib/contexto'
import { borrarComentario, comentar, listarComentarios } from '../lib/data'
import { haceCuanto } from '../lib/util'
import type { Comentario } from '../lib/types'

/**
 * Comentarios de un reporte: cada persona (técnico, encargado, jefe) explica qué sucedió,
 * qué revisó o qué falta. Se cargan al abrirlos para no hacer la lista pesada.
 */
export default function Comentarios({ fallaId }: { fallaId: number }) {
  const { perfil, esJefe } = useCatalogo()
  const [abierto, setAbierto] = useState(false)
  const [lista, setLista] = useState<Comentario[] | null>(null)
  const [texto, setTexto] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  function abrir() {
    setAbierto(!abierto)
    if (lista === null) listarComentarios(fallaId).then(setLista).catch((e: Error) => setError(e.message))
  }

  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (!texto.trim()) return
    setEnviando(true)
    setError(null)
    try {
      const c = await comentar(fallaId, texto.trim(), perfil)
      setLista((xs) => [...(xs ?? []), c])
      setTexto('')
    } catch (er) {
      setError((er as Error).message)
    } finally {
      setEnviando(false)
    }
  }

  async function quitar(c: Comentario) {
    try {
      await borrarComentario(c.id)
      setLista((xs) => xs?.filter((x) => x.id !== c.id) ?? null)
    } catch (er) {
      setError((er as Error).message)
    }
  }

  return (
    <div className="comentarios">
      <button type="button" className="btn ghost chico" onClick={abrir} aria-expanded={abierto}>
        <Icono nombre="lista" tam={15} /> {abierto ? 'Ocultar comentarios' : `Comentarios${lista?.length ? ` (${lista.length})` : ''}: ¿qué sucedió?`}
      </button>
      {abierto && (
        <div className="com-panel">
          {lista === null && !error && <p className="muted">Cargando…</p>}
          {lista?.length === 0 && <p className="muted">Todavía nadie comentó. Explica qué sucedió, qué revisaste o qué falta.</p>}
          {!!lista?.length && (
            <ol className="com-lista">
              {lista.map((c) => (
                <li key={c.id}>
                  <div className="com-cab">
                    <b>{c.autor ?? '—'}</b>
                    <small>{haceCuanto(c.created_at)}</small>
                    {(c.created_by === perfil?.user_id || esJefe) && (
                      <button type="button" className="com-borrar" onClick={() => quitar(c)} aria-label="Borrar comentario">
                        <Icono nombre="basura" tam={14} />
                      </button>
                    )}
                  </div>
                  <p>{c.texto}</p>
                </li>
              ))}
            </ol>
          )}
          <form className="com-form" onSubmit={enviar}>
            <label>
              <span className="label-fila">Tu comentario <BotonDictar onTexto={(t) => setTexto((x) => (x ? `${x} ${t}` : t))} /></span>
              <textarea rows={2} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Ej.: se revisó y era la cadena del extractor de la poza 3; queda en observación" />
            </label>
            <button type="submit" className="btn chico" disabled={enviando || !texto.trim()}>{enviando ? 'Enviando…' : 'Comentar'}</button>
          </form>
          {error && <div className="alerta chica">{error}</div>}
        </div>
      )}
    </div>
  )
}
