import { useState, type FormEvent } from 'react'
import Icono from '../components/Icono'
import { modoDemo, PERFILES_DEMO } from '../lib/data'
import { useCatalogo } from '../lib/contexto'
import { ROLES } from '../lib/util'

export default function Login() {
  const { ingresar, ingresarDemo } = useCatalogo()
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    setEnviando(true)
    setError(null)
    try {
      await ingresar(String(fd.get('email')).trim(), String(fd.get('password')))
    } catch (er) {
      setError((er as Error).message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="login-pantalla">
      <section className="login-info">
        <span className="logo grande"><Icono nombre="gota" tam={34} /></span>
        <h1>Cuidado de máquinas<br />Planta Callao</h1>
        <p>Aquí cada máquina de la planta tiene su ficha. Si algo falla, lo reportas en tres pasos y el jefe lo ve al instante.</p>
        <ul className="roles-lista">
          <li>
            <Icono nombre="persona" tam={22} />
            <span><b>{ROLES.admin.nombre}</b>{ROLES.admin.que}</span>
          </li>
          <li>
            <Icono nombre="equipo" tam={22} />
            <span><b>{ROLES.delegado.nombre}</b>{ROLES.delegado.que}</span>
          </li>
        </ul>
      </section>

      <section className="login-form">
        <h2>Ingresar</h2>
        {modoDemo ? (
          <>
            <p className="muted">Versión de prueba: elige con quién quieres entrar.</p>
            <div className="demo-usuarios">
              {PERFILES_DEMO.map((p) => (
                <button key={p.user_id} type="button" className="demo-usuario" onClick={() => ingresarDemo(p.user_id)}>
                  <Icono nombre={p.rol === 'admin' ? 'persona' : p.rol ? 'equipo' : 'reloj'} tam={22} />
                  <span>
                    <b>{p.nombre}</b>
                    <small>
                      {p.rol ? ROLES[p.rol].nombre : 'Sin rol todavía'}
                      {p.rol === 'delegado' ? (p.etapa_id === 2 ? ' · Recepción' : ' · Descarga') : ''}
                    </small>
                  </span>
                </button>
              ))}
            </div>
          </>
        ) : (
          <form className="form" onSubmit={enviar}>
            <label>Correo<input name="email" type="email" required autoComplete="email" placeholder="nombre@empresa.com" /></label>
            <label>Contraseña<input name="password" type="password" required autoComplete="current-password" /></label>
            {error && <div className="alerta">{error}</div>}
            <button type="submit" className="btn grande" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
            <p className="muted nota">¿No tienes usuario? Pídeselo al jefe de planta.</p>
          </form>
        )}
      </section>
    </div>
  )
}
