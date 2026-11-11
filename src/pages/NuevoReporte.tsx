import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Icono from '../components/Icono'
import { IlustracionSuelta } from '../components/Ilustracion'
import { FormReporte } from '../components/Reportar'
import { useCatalogo } from '../lib/contexto'
import type { Etapa } from '../lib/types'

/**
 * Reportar una falla: basta con elegir el área (la máquina es opcional, dentro del formulario).
 * Es la pantalla principal del trabajador interno.
 */
export default function NuevoReporte() {
  const { etapas, perfil, esTrabajador, esJefe } = useCatalogo()
  const navigate = useNavigate()
  // el encargado solo reporta en su área; jefe y trabajador eligen entre las habilitadas
  const habilitadas = etapas
    .filter((e) => e.estado === 'activo' && (esJefe || esTrabajador || e.id === perfil?.etapa_id))
    .sort((a, b) => a.orden - b.orden)
  const [etapa, setEtapa] = useState<Etapa | null>(habilitadas.length === 1 ? habilitadas[0] : null)
  const [clave, setClave] = useState(0)

  const otra = () => setClave((k) => k + 1)

  return (
    <>
      <section className="saludo">
        <h1>{esTrabajador ? `Hola${perfil?.nombre ? `, ${perfil.nombre.split(' ')[0]}` : ''}` : 'Nuevo reporte'}</h1>
        <p>{etapa ? 'Cuéntanos qué pasa. La máquina es opcional.' : '¿Dónde está el problema? Toca el área.'}</p>
      </section>

      <ol className="migas-pasos" aria-label="Pasos">
        <li className={!etapa ? 'actual' : 'hecho'}>
          <button type="button" onClick={() => setEtapa(null)} disabled={!etapa || habilitadas.length === 1}>
            1. Área{etapa ? `: ${etapa.nombre.split(',')[0]}` : ''}
          </button>
        </li>
        <li className={etapa ? 'actual' : ''}><span>2. ¿Qué pasó?</span></li>
      </ol>

      {!etapa ? (
        <div className="elegir-area">
          {habilitadas.map((e) => (
            <button key={e.id} type="button" className="area-carta" onClick={() => setEtapa(e)}>
              <IlustracionSuelta codigo={e.codigo} ancho={300} />
              <span className="viaje-num">Paso {e.orden}</span>
              <b>{e.nombre}</b>
              <small>{e.explicacion}</small>
            </button>
          ))}
          {habilitadas.length > 0 && <p className="muted nota">Las demás áreas de la planta se sumarán más adelante.</p>}
        </div>
      ) : (
        <section className="panel form-inline" key={`${etapa.id}-${clave}`}>
          <FormReporte
            etapa={etapa}
            onCancelar={() => (habilitadas.length > 1 ? setEtapa(null) : navigate(-1))}
            onListo={() => undefined}
            onTerminar={() => (esTrabajador ? navigate('/reportes') : navigate('/reportes'))}
            textoOtra="Reportar otra falla"
            onOtra={otra}
          />
        </section>
      )}

      {esTrabajador && !etapa && (
        <p className="muted centro-txt">
          <Link to="/reportes"><Icono nombre="historial" tam={16} /> Ver mis reportes y cómo van</Link>
        </p>
      )}
    </>
  )
}
