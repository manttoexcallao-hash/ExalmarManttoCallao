import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Icono from '../components/Icono'
import { IlustracionSuelta } from '../components/Ilustracion'
import { FormReporte } from '../components/Reportar'
import { useCatalogo } from '../lib/contexto'
import { coincide, ESTADOS, iconoFamilia, subtitulo, titulo } from '../lib/util'
import type { Activo, Etapa } from '../lib/types'

/** Reportar una falla eligiendo área y máquina. Es la pantalla principal del trabajador interno. */
export default function NuevoReporte() {
  const { etapas, perfil, esTrabajador, sistemasDe, activosDe } = useCatalogo()
  const navigate = useNavigate()
  const habilitadas = etapas.filter((e) => e.estado === 'activo').sort((a, b) => a.orden - b.orden)
  const [etapa, setEtapa] = useState<Etapa | null>(habilitadas.length === 1 ? habilitadas[0] : null)
  const [activo, setActivo] = useState<Activo | null>(null)
  const [busca, setBusca] = useState('')
  const [clave, setClave] = useState(0)

  const grupos = useMemo(() => {
    if (!etapa) return []
    const q = busca.trim()
    return sistemasDe(etapa.id)
      .map((s) => ({
        s,
        maquinas: activosDe(s.id).filter(
          (a) => a.clasificacion === 'equipo' && (!q || coincide(`${a.descripcion} ${a.familia} ${s.nombre}`, q)),
        ),
      }))
      .filter((g) => g.maquinas.length)
  }, [etapa, busca, sistemasDe, activosDe])

  const reiniciar = () => {
    setActivo(null)
    setBusca('')
    setClave((k) => k + 1)
  }

  return (
    <>
      <section className="saludo">
        <h1>{esTrabajador ? `Hola${perfil?.nombre ? `, ${perfil.nombre.split(' ')[0]}` : ''}` : 'Nuevo reporte'}</h1>
        <p>¿Qué máquina está fallando? Elige dónde está y cuéntanos qué pasa.</p>
      </section>

      <ol className="migas-pasos" aria-label="Pasos">
        <li className={!etapa ? 'actual' : 'hecho'}>
          <button type="button" onClick={() => { setEtapa(null); reiniciar() }} disabled={!etapa}>1. Área{etapa ? `: ${etapa.nombre.split(',')[0]}` : ''}</button>
        </li>
        <li className={etapa && !activo ? 'actual' : activo ? 'hecho' : ''}>
          <button type="button" onClick={reiniciar} disabled={!activo}>2. Máquina{activo ? `: ${titulo(activo)}` : ''}</button>
        </li>
        <li className={activo ? 'actual' : ''}><span>3. ¿Qué pasó?</span></li>
      </ol>

      {!etapa && (
        <div className="elegir-area">
          {habilitadas.map((e) => (
            <button key={e.id} type="button" className="area-carta" onClick={() => setEtapa(e)}>
              <IlustracionSuelta codigo={e.codigo} ancho={300} />
              <span className="viaje-num">Paso {e.orden}</span>
              <b>{e.nombre}</b>
              <small>{e.explicacion}</small>
            </button>
          ))}
          {etapas.filter((e) => e.estado !== 'activo').length > 0 && (
            <p className="muted nota">Las demás áreas de la planta se sumarán más adelante.</p>
          )}
        </div>
      )}

      {etapa && !activo && (
        <section className="panel">
          <label className="buscador">
            <Icono nombre="lupa" tam={20} />
            <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Busca: poza 3, tolva, desaguador, bomba…" autoFocus />
          </label>
          {grupos.length === 0 && <p className="vacio">No encontramos máquinas con “{busca}”.</p>}
          {grupos.map(({ s, maquinas }) => (
            <div key={s.id} className="grupo-maquinas">
              <h3>{s.nombre} <small className="muted">{s.explicacion}</small></h3>
              <div className="botones-maquina">
                {maquinas.map((a) => (
                  <button key={a.id} type="button" className={`maquina-btn estado-${a.estado}`} onClick={() => setActivo(a)}>
                    <Icono nombre={iconoFamilia(a.familia)} tam={26} />
                    <span>
                      <b>{titulo(a)}</b>
                      {subtitulo(a) && <small>{subtitulo(a)}</small>}
                    </span>
                    <i className={`punto-estado ${a.estado}`} title={ESTADOS[a.estado].texto} />
                  </button>
                ))}
              </div>
            </div>
          ))}
        </section>
      )}

      {activo && (
        <section className="panel form-inline" key={clave}>
          <FormReporte
            activo={activo}
            onCancelar={reiniciar}
            onListo={() => undefined}
            onTerminar={() => (esTrabajador ? navigate('/reportes') : reiniciar())}
            textoOtra="Reportar otra falla"
            onOtra={reiniciar}
          />
        </section>
      )}

      {esTrabajador && !activo && (
        <p className="muted centro-txt">
          <Link to="/reportes"><Icono nombre="historial" tam={16} /> Ver mis reportes y cómo van</Link>
        </p>
      )}
    </>
  )
}
