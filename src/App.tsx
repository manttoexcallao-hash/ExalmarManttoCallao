import { NavLink, Route, Routes, Link } from 'react-router-dom'
import { modoDemo, supabase } from './lib/data'
import { useCatalogo } from './lib/contexto'
import Proceso from './pages/Proceso'
import EtapaPage from './pages/Etapa'
import ActivoPage from './pages/Activo'
import Activos from './pages/Activos'
import Calidad from './pages/Calidad'
import Pendientes from './pages/Pendientes'
import Login from './pages/Login'

export default function App() {
  const { cargando, error, sesion } = useCatalogo()
  return (
    <div className="app">
      <header className="topbar">
        <Link to="/" className="marca">
          <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden>
            <rect width="32" height="32" rx="7" fill="currentColor" />
            <path d="M6 19c4-6 8-6 10 0s6 6 10 0" fill="none" stroke="#5ec4c9" strokeWidth="3" strokeLinecap="round" />
          </svg>
          <span>
            <strong>Exalmar</strong> · Planta Callao
            <small>Gestión de activos de mantenimiento</small>
          </span>
        </Link>
        <nav>
          <NavLink to="/" end>Proceso</NavLink>
          <NavLink to="/activos">Activos</NavLink>
          <NavLink to="/calidad">Calidad de datos</NavLink>
          <NavLink to="/pendientes">Pendientes de campo</NavLink>
        </nav>
        <div className="sesion">
          {modoDemo ? (
            <span className="badge demo" title="Sin Supabase configurado: datos locales del inventario">Modo demo</span>
          ) : sesion ? (
            <button type="button" className="btn ghost" onClick={() => supabase!.auth.signOut()}>
              Salir ({sesion.user.email})
            </button>
          ) : (
            <NavLink to="/login" className="btn ghost">Ingresar</NavLink>
          )}
        </div>
      </header>
      <main>
        {cargando ? (
          <p className="vacio">Cargando inventario…</p>
        ) : error ? (
          <div className="alerta">No se pudo cargar la base de datos: {error}</div>
        ) : (
          <Routes>
            <Route path="/" element={<Proceso />} />
            <Route path="/etapa/:codigo" element={<EtapaPage />} />
            <Route path="/activo/:id" element={<ActivoPage />} />
            <Route path="/activos" element={<Activos />} />
            <Route path="/calidad" element={<Calidad />} />
            <Route path="/pendientes" element={<Pendientes />} />
            <Route path="/login" element={<Login />} />
            <Route path="*" element={<p className="vacio">Página no encontrada. <Link to="/">Volver al proceso</Link></p>} />
          </Routes>
        )}
      </main>
      <footer>
        Proyecto Universidad Autónoma del Perú × Exalmar · Fase 1: Descarga y Recepción · Inventario base levantado por Quant (jul–set 2026)
      </footer>
    </div>
  )
}
