import { useState } from 'react'
import Animacion from './Animacion'
import Icono from './Icono'
import { REGLAS_SEGURIDAD, type Guia } from '../lib/mantenimiento'

/** Cómo funciona y cómo cuidar una máquina: rutina diaria, periódica, fallas típicas y seguridad. */
export default function GuiaMantenimiento({ guia, sinCabecera = false }: { guia: Guia; sinCabecera?: boolean }) {
  const [hechos, setHechos] = useState<Set<number>>(new Set())
  const marcar = (i: number) =>
    setHechos((s) => {
      const n = new Set(s)
      if (n.has(i)) n.delete(i)
      else n.add(i)
      return n
    })

  return (
    <div className="guia">
      {!sinCabecera && <div className="guia-cab">
        <div className="guia-anim"><Animacion tipo={guia.animacion} titulo={`Cómo se mueve: ${guia.nombre}`} /></div>
        <div>
          <span className="familia">{guia.nombre}</span>
          <p className="grande-txt">{guia.queHace}</p>
          <p>{guia.comoFunciona}</p>
          {guia.dato && <p className="guia-dato"><Icono nombre="ayuda" tam={16} /> {guia.dato}</p>}
        </div>
      </div>}
      {sinCabecera && <p>{guia.comoFunciona}</p>}
      {sinCabecera && guia.dato && <p className="guia-dato"><Icono nombre="ayuda" tam={16} /> {guia.dato}</p>}

      <div className="guia-grid">
        <section>
          <h3><Icono nombre="pieza" tam={18} /> Sus partes</h3>
          <ul className="chips-lista">{guia.partes.map((p) => <li key={p}>{p}</li>)}</ul>
        </section>
        <section>
          <h3><Icono nombre="check" tam={18} /> Cada día (antes y después de producir)</h3>
          <ul className="checklist">
            {guia.diario.map((p, i) => (
              <li key={p}>
                <label className={hechos.has(i) ? 'hecho' : ''}>
                  <input type="checkbox" checked={hechos.has(i)} onChange={() => marcar(i)} /> {p}
                </label>
              </li>
            ))}
          </ul>
          <small className="muted">Las marcas son solo de ayuda en pantalla; no se guardan.</small>
        </section>
        <section>
          <h3><Icono nombre="calendario" tam={18} /> Cada cierto tiempo y en la veda</h3>
          <ul className="puntos-lista">{guia.periodico.map((p) => <li key={p}>{p}</li>)}</ul>
        </section>
      </div>

      <section>
        <h3><Icono nombre="alerta" tam={18} /> Fallas típicas: cómo reconocerlas y qué hacer</h3>
        <div className="fallas-tipicas">
          {guia.fallas.map((f) => (
            <details key={f.sintoma} className="falla-tipica">
              <summary>{f.sintoma}</summary>
              <p><b>¿Por qué pasa?</b> {f.causa}</p>
              <p><b>¿Qué hacer?</b> {f.queHacer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="seguridad">
        <h3><Icono nombre="candado" tam={18} /> Seguridad primero</h3>
        <ul>{REGLAS_SEGURIDAD.map((r) => <li key={r}>{r}</li>)}</ul>
      </section>
      <p className="muted nota">Guía base armada con lo explicado en el recorrido por la planta (nov. 2026). Mantenimiento Exalmar define las frecuencias y lubricantes exactos.</p>
    </div>
  )
}
