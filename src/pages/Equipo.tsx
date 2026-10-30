import { useEffect, useState } from 'react'
import Icono from '../components/Icono'
import { useCatalogo } from '../lib/contexto'
import { actualizarPerfil, listarPerfiles, modoDemo } from '../lib/data'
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

  async function guardar(p: Perfil, rol: Rol | null, etapaId: number | null, nombre: string) {
    setError(null)
    if (rol === 'delegado' && !etapaId) {
      setError('Elige el área del delegado antes de guardar.')
      return
    }
    try {
      const cambios = { rol, etapa_id: rol === 'delegado' ? etapaId : null, nombre: nombre.trim() || p.nombre }
      await actualizarPerfil(p.user_id, cambios)
      setPerfiles((xs) => xs?.map((x) => (x.user_id === p.user_id ? { ...x, ...cambios } : x)) ?? null)
      setGuardado(p.user_id)
      setTimeout(() => setGuardado(null), 2000)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const ordenados = [...(perfiles ?? [])].sort((a, b) => Number(!!a.rol) - Number(!!b.rol))

  return (
    <>
      <h1>Mi equipo</h1>
      <p className="muted">Aquí decides quién es jefe y quién es delegado de cada área. Cada delegado solo ve las máquinas de su área.</p>

      <details className="panel como-agregar">
        <summary><Icono nombre="ayuda" tam={20} /> ¿Cómo agrego a una persona nueva?</summary>
        <ol>
          <li>Entra a <b>Supabase › Authentication › Users › Add user</b> y escribe su correo y una contraseña (marca <i>Auto Confirm User</i>).</li>
          <li>La persona aparecerá aquí abajo como <b>“Nuevo”</b>.</li>
          <li>Elige su rol y su área y pulsa <b>Guardar</b>. Listo: ya puede entrar.</li>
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
  onGuardar: (p: Perfil, rol: Rol | null, etapaId: number | null, nombre: string) => void
}) {
  const [rol, setRol] = useState<Rol | ''>(p.rol ?? '')
  const [etapaId, setEtapaId] = useState<number | ''>(p.etapa_id ?? '')
  const [nombre, setNombre] = useState(p.nombre ?? '')

  return (
    <li className={!p.rol ? 'nuevo' : ''}>
      <div className="persona">
        <Icono nombre={p.rol === 'admin' ? 'persona' : p.rol ? 'equipo' : 'reloj'} tam={26} />
        <span>
          <input aria-label="Nombre" className="nombre-input" value={nombre} onChange={(e) => setNombre(e.target.value)} disabled={esYo} />
          <small>{p.email}{esYo ? ' · tú' : ''}</small>
        </span>
        {!p.rol && <span className="badge warn">Nuevo</span>}
      </div>
      <label>
        Rol
        <select value={rol} onChange={(e) => setRol(e.target.value as Rol | '')} disabled={esYo}>
          <option value="">Sin acceso</option>
          <option value="delegado">{ROLES.delegado.nombre}</option>
          <option value="admin">{ROLES.admin.nombre}</option>
        </select>
      </label>
      <label>
        Área
        <select value={etapaId} onChange={(e) => setEtapaId(e.target.value ? Number(e.target.value) : '')} disabled={esYo || rol !== 'delegado'}>
          <option value="">{rol === 'delegado' ? 'Elige un área' : rol === 'admin' ? 'Todas' : '—'}</option>
          {etapas.map((e) => (
            <option key={e.id} value={e.id}>{e.nombre}{e.estado !== 'activo' ? ' (próximamente)' : ''}</option>
          ))}
        </select>
      </label>
      <button
        type="button"
        className="btn"
        disabled={esYo}
        onClick={() => onGuardar(p, rol || null, etapaId || null, nombre)}
      >
        {guardado ? <><Icono nombre="check" tam={18} /> Guardado</> : 'Guardar'}
      </button>
    </li>
  )
}
