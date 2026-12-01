import { useState, type FormEvent } from 'react'
import Icono from '../components/Icono'
import { modoDemo, PERFILES_DEMO } from '../lib/data'
import { useCatalogo } from '../lib/contexto'
import { DOCUMENTOS, PAISES } from '../lib/telefono'
import { ROLES } from '../lib/util'
import type { Perfil, Rol } from '../lib/types'

type Modo = 'entrar' | 'crear'

const ICONO_ROL: Record<Rol, 'persona' | 'equipo' | 'micro'> = { admin: 'persona', delegado: 'equipo', trabajador: 'micro' }
const ROLES_LISTA: Rol[] = ['admin', 'delegado', 'trabajador']

/**
 * Ingreso. En el celular se ve primero el logo y el formulario (lo que más se usa);
 * la explicación de los roles queda al final, plegada. En PC va a dos columnas.
 */
export default function Login() {
  const [modo, setModo] = useState<Modo>('entrar')

  return (
    <div className="ingreso">
      <aside className="ingreso-lado" aria-hidden="true">
        <div className="ingreso-lado-txt">
          <h1>Cuidado de máquinas<br />Planta Callao</h1>
          <p>Si una máquina falla, lo reportas en segundos, escribiendo o con una nota de voz, y el encargado lo atiende al instante.</p>
          <ListaRoles />
        </div>
        <small className="ingreso-credito">Universidad Autónoma del Perú × Exalmar</small>
      </aside>

      <main className="ingreso-caja">
        <div className="ingreso-tarjeta">
          <header className="ingreso-marca">
            <img src="/logo-exalmar.png" alt="Pesquera Exalmar S.A.A." width="174" height="56" />
            <div>
              <b>Cuidado de máquinas</b>
              <small>Planta Callao</small>
            </div>
          </header>

          <div className="login-tabs" role="tablist" aria-label="Elige una opción">
            <button type="button" role="tab" aria-selected={modo === 'entrar'} className={modo === 'entrar' ? 'activa' : ''} onClick={() => setModo('entrar')}>Entrar</button>
            <button type="button" role="tab" aria-selected={modo === 'crear'} className={modo === 'crear' ? 'activa' : ''} onClick={() => setModo('crear')}>Crear cuenta</button>
          </div>

          <Formulario modo={modo} key={modo} />
          {modoDemo && modo === 'entrar' && <UsuariosDemo />}
        </div>

        <details className="ingreso-roles-movil">
          <summary><Icono nombre="ayuda" tam={18} /> ¿Qué puedo hacer aquí?</summary>
          <p>Si una máquina falla, lo reportas en segundos, escribiendo o con una nota de voz, y el encargado lo atiende al instante.</p>
          <ListaRoles />
        </details>
        <small className="ingreso-credito movil">Universidad Autónoma del Perú × Exalmar</small>
      </main>
    </div>
  )
}

function Formulario({ modo }: { modo: Modo }) {
  const { ingresar, registrar } = useCatalogo()
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [verClave, setVerClave] = useState(false)

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const v = (k: string) => String(fd.get(k) ?? '').trim()
    const clave = String(fd.get('password') ?? '')
    setEnviando(true)
    setError(null)
    try {
      if (modo === 'entrar') {
        await ingresar(v('usuario'), clave)
      } else {
        if (clave.length < 6) throw new Error('La contraseña debe tener al menos 6 caracteres.')
        await registrar({
          nombre: v('nombre'), codigoPais: v('pais'), celular: v('celular'),
          tipoDocumento: v('tipo_doc'), numeroDocumento: v('num_doc'), email: v('email'), password: clave,
        })
      }
    } catch (er) {
      setError((er as Error).message)
    } finally {
      setEnviando(false)
    }
  }

  const campoClave = (
    <div className="campo">
      <label htmlFor={`clave-${modo}`}>Contraseña</label>
      <span className="campo-clave">
        <input
          id={`clave-${modo}`}
          name="password"
          type={verClave ? 'text' : 'password'}
          required={modo === 'crear' || !modoDemo}
          minLength={modo === 'crear' ? 6 : undefined}
          autoComplete={modo === 'crear' ? 'new-password' : 'current-password'}
          placeholder={modo === 'crear' ? 'Mínimo 6 caracteres' : modoDemo ? 'En la demo puede ir vacía' : ''}
        />
        <button type="button" className="ver-clave" onClick={() => setVerClave(!verClave)} aria-label={verClave ? 'Ocultar contraseña' : 'Mostrar contraseña'} aria-pressed={verClave}>
          {verClave ? 'Ocultar' : 'Ver'}
        </button>
      </span>
    </div>
  )

  return (
    <form className="form ingreso-form" onSubmit={enviar}>
      {modo === 'entrar' ? (
        <label>Correo
          <input name="usuario" type="email" required autoComplete="email" autoCapitalize="none" placeholder="nombre@correo.com" />
        </label>
      ) : (
        <>
          <label>Nombre y apellido<input name="nombre" required minLength={3} autoComplete="name" placeholder="Ej.: Juan Pérez" /></label>
          <CampoDocumento />
          <CampoCelular />
          <label>Correo<input name="email" type="email" required autoComplete="email" autoCapitalize="none" placeholder="nombre@correo.com" /></label>
        </>
      )}
      {campoClave}
      {modo === 'crear' && (
        <p className="muted nota-txt">Entras al instante como <b>{ROLES.trabajador.nombre}</b>, sin confirmar nada. Cuando reportes una falla, el encargado verá tu nombre y tu celular.</p>
      )}
      {error && <div className="alerta" role="alert">{error}</div>}
      <button type="submit" className="btn grande ancho" disabled={enviando}>
        {enviando ? 'Un momento…' : modo === 'entrar' ? 'Entrar' : 'Crear mi cuenta y entrar'}
      </button>
      <p className="muted nota"><Icono nombre="check" tam={16} /> Tu sesión queda guardada en este equipo: la próxima vez entras directo.</p>
    </form>
  )
}

/** Documento de identidad: DNI para peruanos; carné de extranjería, PTP, pasaporte o cédula para extranjeros. */
function CampoDocumento() {
  const [tipo, setTipo] = useState<string>('DNI')
  const doc = DOCUMENTOS.find((d) => d.tipo === tipo) ?? DOCUMENTOS[0]
  return (
    <div className="campo doble">
      <label>Documento
        <select name="tipo_doc" value={tipo} onChange={(e) => setTipo(e.target.value)}>
          {DOCUMENTOS.map((d) => <option key={d.tipo} value={d.tipo}>{d.nombre}</option>)}
        </select>
      </label>
      <label>Número
        <input
          name="num_doc"
          required
          autoCapitalize="characters"
          inputMode={tipo === 'DNI' ? 'numeric' : 'text'}
          maxLength={tipo === 'DNI' ? 8 : 15}
          placeholder={doc.ayuda}
        />
      </label>
    </div>
  )
}

/** Celular con código de país (Perú por defecto) para el personal extranjero. */
function CampoCelular() {
  const [codigo, setCodigo] = useState('51')
  return (
    <div className="campo">
      <label htmlFor="cel-numero">Celular <small className="muted">(para que te contacten rápido cuando reportes)</small></label>
      <span className="campo-celular">
        <select name="pais" aria-label="País del celular" value={codigo} onChange={(e) => setCodigo(e.target.value)}>
          {PAISES.map((p) => <option key={p.codigo} value={p.codigo}>{p.nombre} +{p.codigo}</option>)}
        </select>
        <input id="cel-numero" name="celular" required type="tel" inputMode="tel" autoComplete="tel-national" placeholder={codigo === '51' ? '987654321' : 'número sin el código'} />
      </span>
    </div>
  )
}

function UsuariosDemo() {
  const { ingresarDemo } = useCatalogo()
  const etiqueta = (p: Perfil) => {
    if (!p.rol) return 'Sin acceso todavía'
    const area = p.rol === 'delegado' ? (p.etapa_id === 2 ? ' · Recepción' : ' · Descarga') : ''
    return ROLES[p.rol].nombre + area
  }
  return (
    <details className="demo-plegable" open>
      <summary>Versión de prueba: entrar como…</summary>
      <div className="demo-usuarios">
        {PERFILES_DEMO.map((p) => (
          <button key={p.user_id} type="button" className="demo-usuario" onClick={() => ingresarDemo(p.user_id)}>
            <Icono nombre={p.rol ? ICONO_ROL[p.rol] : 'reloj'} tam={22} />
            <span><b>{p.nombre}</b><small>{etiqueta(p)}</small></span>
          </button>
        ))}
      </div>
    </details>
  )
}

function ListaRoles() {
  return (
    <ul className="roles-lista">
      {ROLES_LISTA.map((rol) => (
        <li key={rol}>
          <Icono nombre={ICONO_ROL[rol]} tam={22} />
          <span><b>{ROLES[rol].nombre}</b>{ROLES[rol].que}</span>
        </li>
      ))}
    </ul>
  )
}
