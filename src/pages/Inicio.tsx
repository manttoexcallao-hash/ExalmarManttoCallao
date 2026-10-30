import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icono from '../components/Icono'
import { useCatalogo } from '../lib/contexto'
import { listarFallas, listarPerfiles } from '../lib/data'
import { ICONO_ETAPA } from '../lib/util'
import Area from './Area'

export default function Inicio() {
  const { esJefe, miEtapa } = useCatalogo()
  if (!esJefe) {
    return miEtapa ? <Area codigo={miEtapa.codigo} /> : <p className="vacio">Tu área todavía no está disponible.</p>
  }
  return <PanelJefe />
}

function PanelJefe() {
  const { perfil, etapas, activos, puedeVerEtapa, sistemasDe } = useCatalogo()
  const [nFallas, setNFallas] = useState<number | null>(null)
  const [nPendientesRol, setNPendientesRol] = useState(0)

  useEffect(() => {
    const semana = Date.now() - 7 * 864e5
    listarFallas().then((f) => setNFallas(f.filter((x) => new Date(x.fecha).getTime() > semana).length)).catch(() => setNFallas(0))
    listarPerfiles().then((p) => setNPendientesRol(p.filter((x) => !x.rol).length)).catch(() => undefined)
  }, [])

  const malas = activos.filter((a) => a.estado !== 'operativo').length
  const porCompletar = activos.filter((a) => a.pendientes).length
  const orden = [...etapas].sort((a, b) => a.orden - b.orden)

  return (
    <>
      <section className="saludo">
        <h1>Hola, {perfil?.nombre ?? 'jefe'}</h1>
        <p>Así está la planta hoy. Toca un área del camino para ver sus máquinas.</p>
      </section>

      <div className="resumen">
        <Link to="/buscar?estado=mal" className={`tile ${malas ? 'rojo' : 'verde'}`}>
          <Icono nombre={malas ? 'alerta' : 'check'} tam={28} />
          <b>{malas}</b>
          <span>{malas === 1 ? 'máquina necesita atención' : 'máquinas necesitan atención'}</span>
        </Link>
        <Link to="/reportes" className="tile">
          <Icono nombre="reloj" tam={28} />
          <b>{nFallas ?? '…'}</b>
          <span>problemas reportados esta semana</span>
        </Link>
        <Link to="/pendientes" className="tile amarillo">
          <Icono nombre="lista" tam={28} />
          <b>{porCompletar}</b>
          <span>fichas con datos por completar</span>
        </Link>
        <Link to="/equipo" className={`tile ${nPendientesRol ? 'amarillo' : ''}`}>
          <Icono nombre="equipo" tam={28} />
          <b>{nPendientesRol}</b>
          <span>{nPendientesRol === 1 ? 'persona espera su área' : 'personas esperan su área'}</span>
        </Link>
      </div>

      <h2 className="seccion">El viaje de la anchoveta</h2>
      <p className="muted">Del barco al saco de harina, en orden. Las áreas con candado se digitalizan en las próximas fases.</p>
      <ol className="viaje">
        {orden.map((e) => {
          const abierta = puedeVerEtapa(e)
          const nSis = sistemasDe(e.id).length
          const cuerpo = (
            <>
              <span className="viaje-icono"><Icono nombre={abierta ? (ICONO_ETAPA[e.codigo] ?? 'pieza') : 'candado'} tam={30} /></span>
              <span className="viaje-num">Paso {e.orden}</span>
              <b>{e.nombre}</b>
              <span className="viaje-txt">{e.explicacion}</span>
              <span className={`badge ${abierta ? 'ok' : 'dev'}`}>{abierta ? `Ver ${nSis} partes` : 'Próximamente'}</span>
            </>
          )
          return (
            <li key={e.id} className={abierta ? 'abierta' : 'cerrada'}>
              {abierta ? <Link to={`/area/${e.codigo}`}>{cuerpo}</Link> : <div>{cuerpo}</div>}
            </li>
          )
        })}
      </ol>
    </>
  )
}
