import type { ReactNode } from 'react'
import { Link, Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth'
import { BarberAgenda } from './pages/BarberAgenda'
import { BarberLogin } from './pages/BarberLogin'
import { Booking } from './pages/Booking'
import { Landing } from './pages/Landing'
import { Login } from './pages/Login'
import { Register } from './pages/Register'

function Shell({ children }: { children: ReactNode }) {
  const { auth, logout } = useAuth()

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link to="/" className="brand-mark">
          Barbearia <span>Almeida</span>
        </Link>
        <nav className="nav-links">
          <Link to="/agendar">Agendar</Link>
          <Link to="/barbeiro/login">Barbeiro</Link>
          {auth ? (
            <button type="button" onClick={logout}>
              Sair
            </button>
          ) : (
            <Link to="/login">Entrar</Link>
          )}
        </nav>
      </header>
      <main className="page">{children}</main>
    </div>
  )
}

export default function App() {
  return (
    <Shell>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/cadastro" element={<Register />} />
        <Route path="/login" element={<Login />} />
        <Route path="/agendar" element={<Booking />} />
        <Route path="/agendar/:barberId" element={<Booking />} />
        <Route path="/barbeiro/login" element={<BarberLogin />} />
        <Route path="/barbeiro/agenda" element={<BarberAgenda />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Shell>
  )
}
