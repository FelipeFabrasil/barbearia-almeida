import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../auth'
import { ClientShell } from '../components/ClientShell'
import { IconPhone, IconUser } from '../components/Icons'

export function Profile() {
  const { auth, logout } = useAuth()
  if (!auth) return <Navigate to="/login" replace />
  if (auth.role !== 'CLIENT') return <Navigate to="/barbeiro/agenda" replace />

  return (
    <ClientShell>
      <section className="tab-screen">
        <h1 className="tab-title">Perfil</h1>
        <div className="profile-card">
          <div className="profile-avatar" aria-hidden>
            <IconUser />
          </div>
          <h2>{auth.fullName}</h2>
          <p className="profile-phone">
            <IconPhone />
            <span>{auth.phone ?? '—'}</span>
          </p>
        </div>

        <div className="profile-actions">
          <button type="button" className="btn btn-primary full" onClick={logout}>
            Sair
          </button>
          <Link className="btn btn-ghost full" to="/barbeiro/login">
            Área do barbeiro
          </Link>
        </div>
      </section>
    </ClientShell>
  )
}
