import { useEffect, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { listarFallas, modoDemo, registrarFalla } from '../lib/data'
import { useCatalogo } from '../lib/contexto'
import { listaPendientes, nombreCorto } from '../lib/util'
import type { Activo, Falla } from '../lib/types'

const ESTADOS: Record<Activo['estado'], string> = {
  operativo: 'Operativo',
  observado: 'Observado',
  fuera_de_servicio: 'Fuera de servicio',
}

export default function ActivoPage() {
  const { id } = useParams()
  const { activos, sistema, etapa, hijos, padre, puedeEditar, sesion, editarActivo } = useCatalogo()
  const a = activos.find((x) => x.id === Number(id))
  const [fallas, setFallas] = useState<Falla[]>([])
  const [msg, setMsg] = useState<string | null>(null)

  useEffect(() => {
    if (a) listarFallas(a.id).then(setFallas).catch((e: Error) => setMsg(e.message))
  }, [a?.id])

  if (!a) return <p className="vacio">Activo no encontrado. <Link to="/activos">Ver todos</Link></p>
  const sis = sistema(a.sistema_id)
  const et = sis ? etapa(sis.etapa_id) : undefined
  const sub = hijos(a)
  const pa = padre(a)
  const pend = listaPendientes(a)
  const horas = fallas.reduce((s, f) => s + (f.horas_parada ?? 0), 0)

  const campos: [string, string | number | null][] = [
    ['N° SAP', a.sap],
    ['SAP equipo superior', a.sap_padre],
    ['Familia', a.familia],
    ['Marca', a.marca],
    ['Modelo / tipo', a.modelo],
    ['N° serie', a.serie],
    ['N° placa', a.placa],
    ['Línea', a.linea],
    [a.tipo_dato ?? 'Dato técnico', a.dato_tecnico],
    ['Potencia (kW)', a.potencia_kw],
    ['Observación', a.observacion],
    ['Inventariado por', a.inventariador ? `${a.inventariador} (${a.fecha_registro ?? 's/f'})` : null],
  ]

  return (
    <>
      <nav className="migas">
        <Link to="/">Proceso</Link> / {et && <Link to={`/etapa/${et.codigo}`}>{et.nombre}</Link>} /{' '}
        {sis && et && <Link to={`/etapa/${et.codigo}?s=${sis.codigo}`}>{sis.codigo}</Link>} / <span>{nombreCorto(a.descripcion)}</span>
      </nav>

      <section className="cabecera ficha-cab">
        <div>
          <span className="familia">{a.clasificacion === 'equipo' ? 'Equipo' : 'Ítem mantenible'} · {a.familia}</span>
          <h1>{nombreCorto(a.descripcion)}</h1>
          <p>{a.descripcion}</p>
        </div>
        <div className="estado-box">
          <label>
            Estado
            <select
              value={a.estado}
              disabled={!puedeEditar}
              onChange={(e) => editarActivo(a.id, { estado: e.target.value as Activo['estado'] }).catch((er: Error) => setMsg(er.message))}
              className={`estado ${a.estado}`}
            >
              {Object.entries(ESTADOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          {a.foto_url && (
            <a className="btn ghost" href={a.foto_url} target="_blank" rel="noreferrer">Ver foto (SharePoint Quant)</a>
          )}
        </div>
      </section>

      {msg && <div className="alerta">{msg}</div>}

      <div className="dos-col">
        <section className="panel">
          <h2>Datos técnicos</h2>
          <dl className="tabla-datos">
            {campos.map(([k, v]) => (
              <div key={k}><dt>{k}</dt><dd>{v ?? <i className="falta">sin dato</i>}</dd></div>
            ))}
          </dl>
          {pend.length > 0 && (
            <div className="pendientes">
              <h3>Por verificar en campo</h3>
              <ul>{pend.map((p) => <li key={p}>{p}</li>)}</ul>
            </div>
          )}
        </section>

        <section className="panel">
          {pa && (
            <>
              <h2>Pertenece a</h2>
              <p><Link to={`/activo/${pa.id}`}>{pa.descripcion}</Link> <span className="muted">SAP {pa.sap}</span></p>
            </>
          )}
          {a.clasificacion === 'equipo' && (
            <>
              <h2>Ítems mantenibles ({sub.length})</h2>
              {sub.length === 0 ? (
                <p className="muted">Sin ítems asociados en el inventario.</p>
              ) : (
                <ul className="lista-simple">
                  {sub.map((h) => (
                    <li key={h.id}>
                      <Link to={`/activo/${h.id}`}>{h.familia}</Link> · {h.marca ?? 's/marca'} {h.modelo ?? ''}{' '}
                      {h.dato_tecnico && <span className="chip">{h.dato_tecnico}</span>}
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}

          <h2>Historial de fallas</h2>
          <p className="muted">{fallas.length} registro(s) · {horas} h de parada acumuladas</p>
          {fallas.length > 0 && (
            <ul className="fallas">
              {fallas.map((f) => (
                <li key={f.id}>
                  <time>{new Date(f.fecha).toLocaleString('es-PE')}</time>
                  <b>{f.sintoma}</b>
                  {f.causa_raiz && <span>Causa raíz: {f.causa_raiz}</span>}
                  {f.accion && <span>Acción: {f.accion}</span>}
                  <small>{f.horas_parada ?? 0} h parada · {f.reportado_por ?? 'anónimo'}</small>
                </li>
              ))}
            </ul>
          )}
          {puedeEditar ? (
            <FormFalla activoId={a.id} onGuardada={(f) => setFallas((x) => [f, ...x])} onError={setMsg} />
          ) : (
            <p className="muted">
              {sesion ? 'Tu usuario es de solo lectura. Pide al administrador el rol de técnico.' : <><Link to="/login">Ingresa</Link> para registrar una falla.</>}
            </p>
          )}
          {modoDemo && <p className="muted nota">Modo demo: las fallas se guardan solo en este navegador.</p>}
        </section>
      </div>
    </>
  )
}

function FormFalla({ activoId, onGuardada, onError }: { activoId: number; onGuardada: (f: Falla) => void; onError: (m: string) => void }) {
  const [abierto, setAbierto] = useState(false)
  const [enviando, setEnviando] = useState(false)

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const horas = fd.get('horas') as string
    setEnviando(true)
    try {
      const f = await registrarFalla({
        activo_id: activoId,
        sintoma: String(fd.get('sintoma')).trim(),
        causa_raiz: (fd.get('causa') as string).trim() || null,
        accion: (fd.get('accion') as string).trim() || null,
        horas_parada: horas ? Number(horas) : null,
        reportado_por: (fd.get('reporta') as string).trim() || null,
      })
      onGuardada(f)
      setAbierto(false)
    } catch (er) {
      onError((er as Error).message)
    } finally {
      setEnviando(false)
    }
  }

  if (!abierto) return <button type="button" className="btn" onClick={() => setAbierto(true)}>+ Registrar falla</button>
  return (
    <form className="form" onSubmit={enviar}>
      <label>Síntoma observado *<input name="sintoma" required placeholder="Ej.: ruido extraño en rodamiento lado accionamiento" /></label>
      <label>Causa raíz (5 porqués)<textarea name="causa" rows={2} /></label>
      <label>Acción tomada<textarea name="accion" rows={2} /></label>
      <div className="fila">
        <label>Horas de parada<input name="horas" type="number" min="0" step="0.25" /></label>
        <label>Reportado por<input name="reporta" /></label>
      </div>
      <div className="fila">
        <button type="submit" className="btn" disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar'}</button>
        <button type="button" className="btn ghost" onClick={() => setAbierto(false)}>Cancelar</button>
      </div>
    </form>
  )
}
