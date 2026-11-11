import Icono from '../components/Icono'
import { useCatalogo } from '../lib/contexto'

export default function SinRol() {
  const { perfil, salir } = useCatalogo()
  return (
    <div className="centro">
      <section className="panel aviso">
        <Icono nombre="reloj" tam={44} />
        <h1>¡Hola{perfil?.nombre ? `, ${perfil.nombre}` : ''}!</h1>
        <p>Tu cuenta existe, pero ahora mismo no tiene acceso.</p>
        <p className="muted">Pídele al jefe de planta que te dé un rol desde la pantalla <b>Equipo</b>. Luego vuelve a entrar.</p>
        <button type="button" className="btn" onClick={() => salir()}>Salir</button>
      </section>
    </div>
  )
}
