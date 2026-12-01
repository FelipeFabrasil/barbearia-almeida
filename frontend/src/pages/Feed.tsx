import { Navigate } from 'react-router-dom'
import { useAuth } from '../auth'
import { BrandHero } from '../components/BrandHero'
import { ClientShell } from '../components/ClientShell'

export function Feed() {
  const { auth } = useAuth()
  if (!auth) return <Navigate to="/login" replace />
  if (auth.role !== 'CLIENT') return <Navigate to="/barbeiro/agenda" replace />

  return (
    <ClientShell>
      <section className="tab-screen">
        <BrandHero compact />
        <h1 className="tab-title center">Feed</h1>
        <p className="muted center feed-copy">
          Novidades, cortes e bastidores da Barbearia Almeida em breve por aqui.
        </p>
      </section>
    </ClientShell>
  )
}
