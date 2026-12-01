import { useEffect, useMemo, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { api, type Appointment } from '../api'
import { useAuth } from '../auth'
import { ClientShell } from '../components/ClientShell'
import { IconCalendar } from '../components/Icons'

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(value))
}

function monthHeading(value: string) {
  const label = new Intl.DateTimeFormat('pt-BR', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(value))
  return label.charAt(0).toUpperCase() + label.slice(1)
}

function groupAppointments(items: Appointment[]) {
  const open = items.filter((item) => item.status !== 'CANCELLED')
  const byMonth = new Map<string, Appointment[]>()
  for (const item of open) {
    const key = monthHeading(item.startsAt)
    const list = byMonth.get(key) ?? []
    list.push(item)
    byMonth.set(key, list)
  }
  return [...byMonth.entries()]
}

export function History() {
  const { auth } = useAuth()
  const [mine, setMine] = useState<Appointment[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const grouped = useMemo(() => groupAppointments(mine), [mine])

  useEffect(() => {
    if (!auth || auth.role !== 'CLIENT') return
    setLoading(true)
    api
      .myAppointments(auth.token)
      .then(setMine)
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Erro ao carregar histórico')
      })
      .finally(() => setLoading(false))
  }, [auth])

  if (!auth) return <Navigate to="/login" replace />
  if (auth.role !== 'CLIENT') return <Navigate to="/barbeiro/agenda" replace />

  const token = auth.token

  async function cancel(id: number) {
    setError(null)
    try {
      await api.cancelAppointment(token, id)
      setMine((prev) => prev.filter((item) => item.id !== id))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao cancelar')
    }
  }

  return (
    <ClientShell>
      <section className="tab-screen">
        <h1 className="tab-title">Histórico</h1>
        {loading ? <p className="muted">Carregando…</p> : null}
        {error ? <p className="error">{error}</p> : null}
        {!loading && grouped.length === 0 ? (
          <p className="muted">Nenhum agendamento ativo.</p>
        ) : null}

        <div className="history-stack">
          {grouped.map(([heading, items]) => (
            <div key={heading} className="history-group">
              <h2>{heading}</h2>
              {items.map((item) => (
                <article className="history-card" key={item.id}>
                  <div className="history-card-head">
                    <img src="/logo-almeida.webp" alt="" width={42} height={42} />
                    <div>
                      <strong>BARBEARIA ALMEIDA</strong>
                      <div className="history-meta">
                        <IconCalendar />
                        <span>{formatDateTime(item.startsAt)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="history-grid">
                    <div>
                      <span className="muted">Profissional</span>
                      <strong>{item.barberName}</strong>
                    </div>
                    <div>
                      <span className="muted">Serviços</span>
                      <strong>{item.serviceName}</strong>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-danger full"
                    onClick={() => cancel(item.id)}
                  >
                    Cancelar
                  </button>
                </article>
              ))}
            </div>
          ))}
        </div>
      </section>
    </ClientShell>
  )
}
