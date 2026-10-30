import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/data'

export default function Login() {
  const nav = useNavigate()
  const [error, setError] = useState<string | null>(null)
  const [cargando, setCargando] = useState(false)

  if (!supabase) return <p className="vacio">En modo demo no se necesita ingresar.</p>

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    setCargando(true)
    setError(null)
    const { error } = await supabase!.auth.signInWithPassword({
      email: String(fd.get('email')),
      password: String(fd.get('password')),
    })
    setCargando(false)
    if (error) setError('Correo o contraseña incorrectos.')
    else nav('/')
  }

  return (
    <section className="panel login">
      <h1>Ingresar</h1>
      <p className="muted">Los usuarios los crea el administrador desde Supabase (Authentication › Users).</p>
      <form className="form" onSubmit={enviar}>
        <label>Correo<input name="email" type="email" required autoComplete="email" /></label>
        <label>Contraseña<input name="password" type="password" required autoComplete="current-password" /></label>
        {error && <div className="alerta">{error}</div>}
        <button type="submit" className="btn" disabled={cargando}>{cargando ? 'Ingresando…' : 'Ingresar'}</button>
      </form>
    </section>
  )
}
