import { useState } from 'react'
import { Link, Navigate, NavLink, Route, Routes } from 'react-router-dom'
import Icono from './components/Icono'
import Ayuda from './components/Ayuda'
import { useCatalogo } from './lib/contexto'
import { modoDemo } from './lib/data'
import { ROLES } from './lib/util'
import Login from './pages/Login'
import SinRol from './pages/SinRol'
import Inicio from './pages/Inicio'
import Area from './pages/Area'
import Maquina from './pages/Maquina'
import Reportes from './pages/Reportes'
import Pendientes from './pages/Pendientes'
import Buscar from './pages/Buscar'
import Equipo from './pages/Equipo'
import Flujograma from './pages/Flujograma'
import NuevoReporte from './pages/NuevoReporte'
import Historial from './pages/Historial'

export default function App() {
  const { iniciando, perfil, cargando, error } = useCatalogo()
  const [ayuda, setAyuda] = useState(false)

  if (iniciando) return <p className="vacio">Cargando…</p>
  if (!perfil) return <Login />
  if (!perfil.rol) return <SinRol />

  return (
    <div className="app">
      <Encabezado onAyuda={() => setAyuda(true)} />
      <main>
        {error && <div className="alerta">No se pudo cargar la información: {error}</div>}
        {cargando ? <p className="vacio">Cargando máquinas…</p> : <Rutas />}
      </main>
      <footer>Universidad Autónoma del Perú × Exalmar · Planta Callao: 11 etapas (fichas completas en Descarga y Recepción)</footer>
      {ayuda && <Ayuda onCerrar={() => setAyuda(false)} />}
    </div>
  )
}

function Encabezado({ onAyuda }: { onAyuda: () => void }) {
  const { perfil, miEtapa, salir } = useCatalogo()
  if (!perfil?.rol) return null
  return (
    <header className="topbar">
      <Link to="/" className="marca" aria-label="Inicio: Pesquera Exalmar, Planta Callao">
        <span className="logo-barra"><img src="/logo-exalmar.png" alt="Pesquera Exalmar" width="93" height="30" /></span>
        <span>
          Planta Callao
          <small>Cuidado de máquinas</small>
        </span>
      </Link>
      <Menu />
      <div className="usuario">
        <button type="button" className="btn ghost claro" onClick={onAyuda} aria-label="¿Cómo se usa?">
          <Icono nombre="ayuda" tam={18} /> <span className="txt-ayuda">¿Cómo se usa?</span>
        </button>
        <span className="chip-usuario" title={perfil.email ?? ''}>
          <Icono nombre="persona" tam={18} />
          <span>
            {perfil.nombre ?? perfil.email}
            <small>{ROLES[perfil.rol].nombre}{miEtapa ? ` · ${miEtapa.nombre}` : ''}{modoDemo ? ' · demo' : ''}</small>
          </span>
        </span>
        <button type="button" className="btn ghost claro" onClick={() => salir()} aria-label="Salir">
          <Icono nombre="salir" tam={18} />
        </button>
      </div>
    </header>
  )
}

function Menu() {
  const { esJefe, esTrabajador } = useCatalogo()
  if (esTrabajador) {
    return (
      <nav aria-label="Menú principal">
        <NavLink to="/" end><Icono nombre="alerta" tam={18} />Reportar falla</NavLink>
        <NavLink to="/reportes"><Icono nombre="historial" tam={18} />Mis reportes</NavLink>
      </nav>
    )
  }
  return (
    <nav aria-label="Menú principal">
      <NavLink to="/" end><Icono nombre="casa" tam={18} />{esJefe ? 'Inicio' : 'Mi área'}</NavLink>
      <NavLink to="/flujograma"><Icono nombre="flecha" tam={18} />Flujograma</NavLink>
      <NavLink to="/reportes"><Icono nombre="alerta" tam={18} />Reportes</NavLink>
      <NavLink to="/historial"><Icono nombre="historial" tam={18} />Histórico</NavLink>
      <NavLink to="/pendientes"><Icono nombre="lista" tam={18} />Por completar</NavLink>
      <NavLink to="/buscar"><Icono nombre="lupa" tam={18} />Buscar</NavLink>
      {esJefe && <NavLink to="/equipo"><Icono nombre="equipo" tam={18} />Equipo</NavLink>}
    </nav>
  )
}

function Rutas() {
  const { esJefe, esTrabajador } = useCatalogo()
  if (esTrabajador) {
    // el trabajador interno solo reporta y ve sus reportes
    return (
      <Routes>
        <Route path="/" element={<NuevoReporte />} />
        <Route path="/reportes" element={<Reportes />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    )
  }
  return (
    <Routes>
      <Route path="/" element={<Inicio />} />
      <Route path="/reportar" element={<NuevoReporte />} />
      <Route path="/historial" element={<Historial />} />
      <Route path="/area/:codigo" element={<Area />} />
      <Route path="/maquina/:id" element={<Maquina />} />
      <Route path="/flujograma" element={<Flujograma />} />
      <Route path="/reportes" element={<Reportes />} />
      <Route path="/pendientes" element={<Pendientes />} />
      <Route path="/buscar" element={<Buscar />} />
      <Route path="/equipo" element={esJefe ? <Equipo /> : <Navigate to="/" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
