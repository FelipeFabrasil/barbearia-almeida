import { useEffect, useMemo, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { api, type Appointment } from '../api'
import { useAuth } from '../auth'

function isoDate(date: Date) {
  const offset = date.getTimezoneOffset()
  const local = new Date(date.getTime() - offset * 60_000)
  return local.toISOString().slice(0, 10)
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))
}

export function BarberAgenda() {
  const { auth } = useAuth()
  const range = useMemo(() => {
    const from = new Date()
    const to = new Date()
    to.setDate(to.getDate() + 6)
    return { from: isoDate(from), to: isoDate(to) }
  }, [])
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!auth || auth.role !== 'BARBER') return
    setLoading(true)
    api
      .barberAgenda(auth.token, range.from, range.to)
      .then((data) => setAppointments(data.appointments))
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Erro ao carregar agenda')
      })
      .finally(() => setLoading(false))
  }, [auth, range.from, range.to])

  if (!auth) return <Navigate to="/barbeiro/login" replace />
  if (auth.role !== 'BARBER') return <Navigate to="/agendar" replace />

  return (
    <section className="stack">
      <div>
        <h1 className="section-title">Agenda</h1>
        <p className="section-lead">
          Olá, {auth.fullName}. Próximos 7 dias ({range.from} → {range.to}).
        </p>
      </div>
      <div className="panel">
        {loading ? <p className="muted">Carregando…</p> : null}
        {error ? <p className="error">{error}</p> : null}
        {!loading && appointments.length === 0 ? (
          <p className="muted">Nenhum horário marcado neste período.</p>
        ) : null}
        <div className="list">
          {appointments.map((item) => (
            <div className="list-item" key={item.id}>
              <div>
                <strong>
                  {formatDateTime(item.startsAt)} · {item.serviceName}
                </strong>
                <div className="muted">
                  {item.clientName} · {item.clientPhone}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
