import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Animacion from './Animacion'
import GuiaMantenimiento from './GuiaMantenimiento'
import Icono from './Icono'
import { useCatalogo } from '../lib/contexto'
import { maquinasDelPaso, RECORRIDO } from '../lib/recorrido'
import { ESTADOS, subtitulo, titulo } from '../lib/util'

/**
 * Recorrido animado de Descarga y Recepción, máquina por máquina:
 * qué hace cada una, cómo se mueve, en qué estado está y cómo se cuida.
 */
export default function RecorridoFase1() {
  const { activosPlanta, sistema, etapas, puedeVerEtapa } = useCatalogo()
  const [sel, setSel] = useState(0)
  const [auto, setAuto] = useState(false)
  const detalle = useRef<HTMLElement>(null)

  const codigoSistema = (a: { sistema_id: number }) => sistema(a.sistema_id)?.codigo
  const maquinas = useMemo(
    () => RECORRIDO.map((p) => maquinasDelPaso(p, activosPlanta, codigoSistema)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activosPlanta],
  )

  // "Reproducir": avanza solo cada 7 segundos
  useEffect(() => {
    if (!auto) return
    const t = setInterval(() => setSel((i) => (i + 1) % RECORRIDO.length), 7000)
    return () => clearInterval(t)
  }, [auto])

  function elegir(i: number) {
    setSel(i)
    setAuto(false)
    if (window.matchMedia('(max-width: 900px)').matches) {
      setTimeout(() => detalle.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
    }
  }

  const paso = RECORRIDO[sel]
  const lista = maquinas[sel]
  const etapa = etapas.find((e) => e.codigo === paso.etapa)
  const puedeAbrir = etapa ? puedeVerEtapa(etapa) : false

  return (
    <div className="recorrido">
      <div className="recorrido-barra">
        <p className="muted">
          Toca cada paso para ver qué hace la máquina, cómo se mueve y cómo se cuida. Así llega la anchoveta desde el barco hasta las cocinas.
        </p>
        <div className="botones-diagrama">
          <button type="button" className={`btn ${auto ? 'ghost' : ''}`} onClick={() => setAuto(!auto)}>
            <Icono nombre={auto ? 'pausa' : 'play'} tam={18} /> {auto ? 'Pausar' : 'Reproducir recorrido'}
          </button>
        </div>
      </div>

      <div className="recorrido-split">
        <ol className="recorrido-pasos">
          {RECORRIDO.map((p, i) => {
            const ms = maquinas[i]
            const primeraDeEtapa = i === 0 || RECORRIDO[i - 1].etapa !== p.etapa
            const peor = ms.some((a) => a.estado === 'fuera_de_servicio') ? 'fuera_de_servicio' : ms.some((a) => a.estado === 'observado') ? 'observado' : 'operativo'
            return (
              <li key={p.id} className={`${i === sel ? 'sel' : ''} ${i < sel ? 'pasado' : ''}`}>
                {primeraDeEtapa && (
                  <h3 className="recorrido-etapa">{p.etapa === 'DESCA' ? '1 · Descarga (en la chata)' : '2 · Recepción, pesaje y almacenamiento'}</h3>
                )}
                <button type="button" onClick={() => elegir(i)} aria-current={i === sel}>
                  <span className="rp-num">{i + 1}</span>
                  <span className="rp-anim"><Animacion tipo={p.animacion} titulo={p.titulo} /></span>
                  <span className="rp-txt">
                    <b>{p.titulo}</b>
                    <small>{p.resumen}</small>
                  </span>
                  {ms.length > 0 && <i className={`punto-estado ${peor}`} title={`${ms.length} máquina${ms.length === 1 ? '' : 's'}`} />}
                </button>
              </li>
            )
          })}
          <li className="recorrido-fin">
            <p><Icono nombre="olla" tam={22} /><span>Sigue en <b>Cocción</b> (en desarrollo).</span></p>
            <p><Icono nombre="hoja" tam={22} /><span>El agua usada va a <b>tanques con sensores de color</b>: la clara se descarta, la roja pasa al <b>PAMA</b>, donde se recuperan sólidos, espuma, grasa y aceite (~9 %) antes de devolver el agua al mar.</span></p>
          </li>
        </ol>

        <section className="panel recorrido-detalle" ref={detalle} key={paso.id} aria-live="polite">
          <span className="familia">Paso {sel + 1} de {RECORRIDO.length} · {etapa?.nombre}</span>
          <h2>{paso.titulo}</h2>
          <div className="rd-anim"><Animacion tipo={paso.animacion} titulo={paso.titulo} /></div>
          <p className="grande-txt">{paso.resumen}</p>
          {paso.datos && (
            <dl className="rd-datos">
              {paso.datos.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
            </dl>
          )}

          {lista.length > 0 && (
            <>
              <h3>Sus máquinas ({lista.length})</h3>
              <ul className="rd-maquinas">
                {lista.map((a) => {
                  const contenido = (
                    <>
                      <i className={`punto-estado ${a.estado}`} />
                      <span><b>{titulo(a)}</b>{subtitulo(a) && <small>{subtitulo(a)}</small>}</span>
                      <small className="muted">{ESTADOS[a.estado].corto}</small>
                    </>
                  )
                  return <li key={a.id}>{puedeAbrir ? <Link to={`/maquina/${a.id}`}>{contenido}</Link> : <div>{contenido}</div>}</li>
                })}
              </ul>
            </>
          )}

          {paso.guia && (
            <details className="rd-guia" open>
              <summary><Icono nombre="llave" tam={18} /> Cómo funciona y cómo cuidarla</summary>
              <GuiaMantenimiento guia={paso.guia} sinCabecera />
            </details>
          )}

          <div className="modal-acciones">
            <button type="button" className="btn ghost" disabled={sel === 0} onClick={() => elegir(sel - 1)}>Anterior</button>
            <button type="button" className="btn grande" disabled={sel === RECORRIDO.length - 1} onClick={() => elegir(sel + 1)}>Siguiente paso</button>
          </div>
        </section>
      </div>
    </div>
  )
}
