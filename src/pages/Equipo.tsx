import { useEffect, useState } from 'react'
import Icono from '../components/Icono'
import { useCatalogo } from '../lib/contexto'
import { actualizarPerfil, listarPerfiles, modoDemo } from '../lib/data'
import { celularValido, mostrarCelular, nombreDocumento, normalizarCelular } from '../lib/telefono'
import { ROLES } from '../lib/util'
import type { Perfil, Rol } from '../lib/types'

export default function Equipo() {
  const { etapas, perfil: yo } = useCatalogo()
  const [perfiles, setPerfiles] = useState<Perfil[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [guardado, setGuardado] = useState<string | null>(null)

  useEffect(() => {
    listarPerfiles().then(setPerfiles).catch((e: Error) => setError(e.message))
  }, [])

  async function guardar(p: Perfil, rol: Rol | null, etapaId: number | null, nombre: string, celular: string) {
    setError(null)
    if (rol === 'delegado' && !etapaId) {
      setError('Elige el área del encargado antes de guardar.')
      return
    }
    try {
      const cel = normalizarCelular(celular)
      if (celular.trim() && !celularValido(cel)) {
        setError('Revisa el celular: 9 dígitos si es de Perú, o con su código de país (ej. +58 412 1234567).')
        return
      }
      const cambios = { rol, etapa_id: rol === 'delegado' ? etapaId : null, nombre: nombre.trim() || p.nombre, celular: cel || null }
      await actualizarPerfil(p.user_id, cambios)
      setPerfiles((xs) => xs?.map((x) => (x.user_id === p.user_id ? { ...x, ...cambios } : x)) ?? null)
      setGuardado(p.user_id)
      setTimeout(() => setGuardado(null), 2000)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const peso = (r: Rol | null) => (r === 'admin' ? 0 : r === 'delegado' ? 1 : r === 'trabajador' ? 2 : 3)
  const ordenados = [...(perfiles ?? [])].sort((a, b) => peso(a.rol) - peso(b.rol) || (a.nombre ?? '').localeCompare(b.nombre ?? ''))

  return (
    <>
      <h1>Mi equipo</h1>
      <p className="muted">Aquí decides el rol de cada persona: <b>{ROLES.admin.nombre}</b>, <b>{ROLES.delegado.nombre}</b> (ve, atiende y cierra los reportes de su área) o <b>{ROLES.trabajador.nombre}</b> (solo reporta fallas).</p>

      <details className="panel como-agregar">
        <summary><Icono nombre="ayuda" tam={20} /> ¿Cómo agrego a una persona nueva?</summary>
        <ol>
          <li>La persona abre la página y toca <b>Crear cuenta</b>: pone su nombre, documento (DNI, carné de extranjería, PTP, pasaporte o cédula), celular, correo y una contraseña.</li>
          <li>Entra al instante como <b>{ROLES.trabajador.nombre}</b> y ya puede reportar fallas.</li>
          <li>Si será encargado de un área, búscala aquí abajo, cambia su rol, elige el área y pulsa <b>Guardar</b>.</li>
        </ol>
        {modoDemo && <p className="muted">En la versión de prueba los cambios se guardan solo en este navegador.</p>}
      </details>

      {error && <div className="alerta">{error}</div>}
      {perfiles === null ? (
        <p className="vacio">Cargando…</p>
      ) : (
        <ul className="lista-equipo">
          {ordenados.map((p) => (
            <FilaPersona
              key={p.user_id}
              p={p}
              esYo={p.user_id === yo?.user_id}
              etapas={etapas}
              guardado={guardado === p.user_id}
              onGuardar={guardar}
            />
          ))}
        </ul>
      )}
    </>
  )
}

const ICONO_ROL: Record<Rol, 'persona' | 'equipo' | 'micro'> = { admin: 'persona', delegado: 'equipo', trabajador: 'micro' }
const TEXTO_SIN_AREA: Record<Rol | 'ninguno', string> = { delegado: 'Elige un área', admin: 'Todas', trabajador: 'Cualquiera', ninguno: '—' }

function FilaPersona({
  p,
  esYo,
  etapas,
  guardado,
  onGuardar,
}: {
  p: Perfil
  esYo: boolean
  etapas: { id: number; nombre: string; estado: string }[]
  guardado: boolean
  onGuardar: (p: Perfil, rol: Rol | null, etapaId: number | null, nombre: string, celular: string) => void
}) {
  const [rol, setRol] = useState<Rol | ''>(p.rol ?? '')
  const [etapaId, setEtapaId] = useState<number | ''>(p.etapa_id ?? '')
  const [nombre, setNombre] = useState(p.nombre ?? '')
  const [celular, setCelular] = useState(p.celular ? mostrarCelular(p.celular) : '')

  return (
    <li className={!p.rol ? 'nuevo' : ''}>
      <div className="persona">
        <Icono nombre={p.rol ? ICONO_ROL[p.rol] : 'reloj'} tam={26} />
        <span>
          <input aria-label="Nombre" className="nombre-input" value={nombre} onChange={(e) => setNombre(e.target.value)} disabled={esYo} />
          <small>{p.email ?? '—'}{esYo ? ' · tú' : ''}</small>
          {p.numero_documento && <small>{nombreDocumento(p.tipo_documento)}: {p.numero_documento}</small>}
        </span>
        {!p.rol && <span className="badge warn">Sin acceso</span>}
      </div>
      <label>
        Celular
        <input value={celular} onChange={(e) => setCelular(e.target.value)} inputMode="tel" placeholder="987 654 321 o +58 412…" disabled={esYo} />
      </label>
      <label>
        Rol
        <select value={rol} onChange={(e) => setRol(e.target.value as Rol | '')} disabled={esYo}>
          <option value="">Sin acceso</option>
          <option value="trabajador">{ROLES.trabajador.nombre}</option>
          <option value="delegado">{ROLES.delegado.nombre}</option>
          <option value="admin">{ROLES.admin.nombre}</option>
        </select>
      </label>
      <label>
        Área
        <select value={etapaId} onChange={(e) => setEtapaId(e.target.value ? Number(e.target.value) : '')} disabled={esYo || rol !== 'delegado'}>
          <option value="">{TEXTO_SIN_AREA[rol || 'ninguno']}</option>
          {etapas.map((e) => (
            <option key={e.id} value={e.id}>{e.nombre}{e.estado !== 'activo' ? ' (próximamente)' : ''}</option>
          ))}
        </select>
      </label>
      <button
        type="button"
        className="btn"
        disabled={esYo}
        onClick={() => onGuardar(p, rol || null, etapaId || null, nombre, celular)}
      >
        {guardado ? <><Icono nombre="check" tam={18} /> Guardado</> : 'Guardar'}
      </button>
    </li>
  )
}
