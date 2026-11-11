import { useState, type FormEvent } from 'react'
import Icono from '../components/Icono'
import { modoDemo, PERFILES_DEMO } from '../lib/data'
import { useCatalogo } from '../lib/contexto'
import { ROLES } from '../lib/util'
import type { Rol } from '../lib/types'

type Modo = 'entrar' | 'crear'

export default function Login() {
  const { ingresar, ingresarDemo, registrar } = useCatalogo()
  const [modo, setModo] = useState<Modo>('entrar')
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const v = (k: string) => String(fd.get(k) ?? '').trim()
    setEnviando(true)
    setError(null)
    try {
      if (modo === 'entrar') {
        await ingresar(v('usuario'), String(fd.get('password')))
      } else {
        if (String(fd.get('password')).length < 6) throw new Error('La contraseña debe tener al menos 6 caracteres.')
        await registrar({ nombre: v('nombre'), celular: v('celular'), email: v('email'), password: String(fd.get('password')) })
      }
    } catch (er) {
      setError((er as Error).message)
    } finally {
      setEnviando(false)
    }
  }

  const roles: { rol: Rol; icono: 'persona' | 'equipo' | 'micro' }[] = [
    { rol: 'admin', icono: 'persona' },
    { rol: 'delegado', icono: 'equipo' },
    { rol: 'trabajador', icono: 'micro' },
  ]

  return (
    <div className="login-pantalla">
      <section className="login-info">
        <span className="logo grande"><Icono nombre="gota" tam={34} /></span>
        <h1>Cuidado de máquinas<br />Planta Callao</h1>
        <p>Si una máquina falla, lo reportas en segundos, escribiendo o con una nota de voz, y el encargado lo atiende al instante.</p>
        <ul className="roles-lista">
          {roles.map(({ rol, icono }) => (
            <li key={rol}>
              <Icono nombre={icono} tam={22} />
              <span><b>{ROLES[rol].nombre}</b>{ROLES[rol].que}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="login-form">
        <div className="login-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={modo === 'entrar'} className={modo === 'entrar' ? 'activa' : ''} onClick={() => { setModo('entrar'); setError(null) }}>Entrar</button>
          <button type="button" role="tab" aria-selected={modo === 'crear'} className={modo === 'crear' ? 'activa' : ''} onClick={() => { setModo('crear'); setError(null) }}>Crear cuenta</button>
        </div>

        <form className="form" onSubmit={enviar} key={modo}>
          {modo === 'entrar' ? (
            <>
              <label>Correo o número de celular
                <input name="usuario" required autoComplete="username" placeholder="nombre@correo.com o 987654321" />
              </label>
              <label>Contraseña
                <input name="password" type="password" required={!modoDemo} autoComplete="current-password" placeholder={modoDemo ? 'En la demo puede ir vacía' : ''} />
              </label>
            </>
          ) : (
            <>
              <label>Nombre y apellido<input name="nombre" required autoComplete="name" placeholder="Ej.: Juan Pérez" /></label>
              <label>Celular<input name="celular" required inputMode="tel" autoComplete="tel" placeholder="987654321" pattern="[0-9 +]{9,15}" /></label>
              <label>Correo <small className="muted">(opcional)</small><input name="email" type="email" autoComplete="email" placeholder="Si no tienes, déjalo vacío" /></label>
              <label>Contraseña<input name="password" type="password" required minLength={6} autoComplete="new-password" placeholder="Mínimo 6 caracteres" /></label>
              <p className="muted nota">Entras al instante como <b>{ROLES.trabajador.nombre}</b>, sin confirmar nada. Luego ingresas con tu celular.</p>
            </>
          )}
          {error && <div className="alerta">{error}</div>}
          <button type="submit" className="btn grande" disabled={enviando}>
            {enviando ? 'Un momento…' : modo === 'entrar' ? 'Entrar' : 'Crear mi cuenta y entrar'}
          </button>
          <p className="muted nota"><Icono nombre="check" tam={16} /> Tu sesión queda guardada en este equipo: la próxima vez entras directo.</p>
        </form>

        {modoDemo && modo === 'entrar' && (
          <>
            <p className="muted demo-titulo">Versión de prueba: o toca con quién quieres entrar.</p>
            <div className="demo-usuarios">
              {PERFILES_DEMO.map((p) => (
                <button key={p.user_id} type="button" className="demo-usuario" onClick={() => ingresarDemo(p.user_id)}>
                  <Icono nombre={p.rol === 'admin' ? 'persona' : p.rol === 'delegado' ? 'equipo' : p.rol === 'trabajador' ? 'micro' : 'reloj'} tam={22} />
                  <span>
                    <b>{p.nombre}</b>
                    <small>
                      {p.rol ? ROLES[p.rol].nombre : 'Sin acceso todavía'}
                      {p.rol === 'delegado' ? (p.etapa_id === 2 ? ' · Recepción' : ' · Descarga') : ''}
                    </small>
                  </span>
                </button>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  )
}
