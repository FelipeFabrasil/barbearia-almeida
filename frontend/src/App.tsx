import type { ReactNode } from 'react'
import { Link, Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth'
import { DemoBanner } from './components/DemoBanner'
import { BarberAgenda } from './pages/BarberAgenda'
import { BarberLogin } from './pages/BarberLogin'
import { Booking } from './pages/Booking'
import { Feed } from './pages/Feed'
import { History } from './pages/History'
import { Landing } from './pages/Landing'
import { Login } from './pages/Login'
import { Profile } from './pages/Profile'
import { Register } from './pages/Register'

function PublicShell({ children }: { children: ReactNode }) {
  return (
    <div className="public-shell">
      <DemoBanner />
      {children}
    </div>
  )
}

function BarberShell({ children }: { children: ReactNode }) {
  const { auth, logout } = useAuth()

  return (
    <div className="app-shell">
      <DemoBanner />
      <header className="topbar">
        <Link to="/" className="brand-mark">
          <img src="/logo-almeida.webp" alt="" width={36} height={36} />
          Barbearia <span>Almeida</span>
        </Link>
        <nav className="nav-links">
          <Link to="/agendar">Cliente</Link>
          {auth ? (
            <button type="button" onClick={logout}>
              Sair
            </button>
          ) : (
            <Link to="/barbeiro/login">Entrar</Link>
          )}
        </nav>
      </header>
      <main className="page">{children}</main>
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <PublicShell>
            <Landing />
          </PublicShell>
        }
      />
      <Route
        path="/cadastro"
        element={
          <PublicShell>
            <Register />
          </PublicShell>
        }
      />
      <Route
        path="/login"
        element={
          <PublicShell>
            <Login />
          </PublicShell>
        }
      />
      <Route path="/agendar" element={<Booking />} />
      <Route path="/agendar/:barberId" element={<Booking />} />
      <Route path="/historico" element={<History />} />
      <Route path="/feed" element={<Feed />} />
      <Route path="/perfil" element={<Profile />} />
      <Route
        path="/barbeiro/login"
        element={
          <PublicShell>
            <BarberLogin />
          </PublicShell>
        }
      />
      <Route
        path="/barbeiro/agenda"
        element={
          <BarberShell>
            <BarberAgenda />
          </BarberShell>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
