import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import {
  api,
  type Appointment,
  type Barber,
  type ServiceOffering,
  type Slot,
} from '../api'
import { useAuth } from '../auth'

function todayIso() {
  const d = new Date()
  const offset = d.getTimezoneOffset()
  const local = new Date(d.getTime() - offset * 60_000)
  return local.toISOString().slice(0, 10)
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(value))
}

function formatTime(value: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))
}

function formatMoney(value: number) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value)
}

export function Booking() {
  const { auth } = useAuth()
  const [step, setStep] = useState(1)
  const [barbers, setBarbers] = useState<Barber[]>([])
  const [services, setServices] = useState<ServiceOffering[]>([])
  const [slots, setSlots] = useState<Slot[]>([])
  const [mine, setMine] = useState<Appointment[]>([])
  const [barberId, setBarberId] = useState<number | null>(null)
  const [serviceId, setServiceId] = useState<number | null>(null)
  const [date, setDate] = useState(todayIso())
  const [startsAt, setStartsAt] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [confirmed, setConfirmed] = useState<Appointment | null>(null)

  const selectedBarber = useMemo(
    () => barbers.find((b) => b.id === barberId) ?? null,
    [barbers, barberId],
  )
  const selectedService = useMemo(
    () => services.find((s) => s.id === serviceId) ?? null,
    [services, serviceId],
  )

  useEffect(() => {
    if (!auth || auth.role !== 'CLIENT') return
    Promise.all([api.listBarbers(), api.listServices(), api.myAppointments(auth.token)])
      .then(([b, s, a]) => {
        setBarbers(b)
        setServices(s)
        setMine(a)
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Erro ao carregar dados')
      })
  }, [auth])

  useEffect(() => {
    if (!barberId || !serviceId || !date) return
    setLoading(true)
    setError(null)
    api
      .listSlots(barberId, serviceId, date)
      .then(setSlots)
      .catch((err: unknown) => {
        setSlots([])
        setError(err instanceof Error ? err.message : 'Erro ao buscar horários')
      })
      .finally(() => setLoading(false))
  }, [barberId, serviceId, date])

  if (!auth) return <Navigate to="/login" replace />
  if (auth.role !== 'CLIENT') return <Navigate to="/barbeiro/agenda" replace />

  const token = auth.token
  const clientName = auth.fullName

  async function confirm() {
    if (!barberId || !serviceId || !startsAt) return
    setLoading(true)
    setError(null)
    try {
      const appointment = await api.createAppointment(token, {
        barberId,
        serviceId,
        startsAt,
      })
      setConfirmed(appointment)
      setMine((prev) => [...prev, appointment])
      setStep(4)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível confirmar')
    } finally {
      setLoading(false)
    }
  }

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
    <section className="stack">
      <div>
        <h1 className="section-title">Agendar</h1>
        <p className="section-lead">
          Olá, {clientName}. Escolha barbeiro, serviço e horário disponível.
        </p>
      </div>

      <div className="steps">
        <span className={step === 1 ? 'on' : ''}>1. Barbeiro</span>
        <span className={step === 2 ? 'on' : ''}>2. Serviço e data</span>
        <span className={step === 3 ? 'on' : ''}>3. Horário</span>
        <span className={step === 4 ? 'on' : ''}>4. Confirmação</span>
      </div>

      {step === 1 ? (
        <div className="panel stack">
          <div className="choice-grid">
            {barbers.map((barber) => (
              <button
                key={barber.id}
                type="button"
                className={`choice ${barberId === barber.id ? 'active' : ''}`}
                onClick={() => {
                  setBarberId(barber.id)
                  setStartsAt(null)
                  setStep(2)
                }}
              >
                <strong>{barber.name}</strong>
                <span>Horários conforme a agenda do barbeiro</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="panel stack">
          <p className="muted">Barbeiro: {selectedBarber?.name}</p>
          <div className="choice-grid">
            {services.map((service) => (
              <button
                key={service.id}
                type="button"
                className={`choice ${serviceId === service.id ? 'active' : ''}`}
                onClick={() => {
                  setServiceId(service.id)
                  setStartsAt(null)
                }}
              >
                <strong>{service.name}</strong>
                <span>
                  {service.durationMinutes} min · {formatMoney(service.price)}
                </span>
              </button>
            ))}
          </div>
          <label>
            Data
            <input
              type="date"
              value={date}
              min={todayIso()}
              onChange={(e) => {
                setDate(e.target.value)
                setStartsAt(null)
              }}
            />
          </label>
          <div className="cta-row">
            <button className="btn btn-ghost" type="button" onClick={() => setStep(1)}>
              Voltar
            </button>
            <button
              className="btn btn-primary"
              type="button"
              disabled={!serviceId}
              onClick={() => setStep(3)}
            >
              Ver horários
            </button>
          </div>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="panel stack">
          <p className="muted">
            {selectedBarber?.name} · {selectedService?.name} · {date}
          </p>
          {loading ? <p className="muted">Carregando horários…</p> : null}
          {!loading && slots.length === 0 ? (
            <p className="muted">Nenhum horário disponível neste dia.</p>
          ) : null}
          <div className="slot-grid">
            {slots.map((slot) => (
              <button
                key={slot.startsAt}
                type="button"
                className={`slot ${startsAt === slot.startsAt ? 'active' : ''}`}
                onClick={() => setStartsAt(slot.startsAt)}
              >
                {formatTime(slot.startsAt)}
              </button>
            ))}
          </div>
          <div className="cta-row">
            <button className="btn btn-ghost" type="button" onClick={() => setStep(2)}>
              Voltar
            </button>
            <button
              className="btn btn-primary"
              type="button"
              disabled={!startsAt || loading}
              onClick={confirm}
            >
              Confirmar agendamento
            </button>
          </div>
        </div>
      ) : null}

      {step === 4 && confirmed ? (
        <div className="panel stack">
          <p className="success">Agendamento confirmado.</p>
          <p>
            {confirmed.serviceName} com {confirmed.barberName}
            <br />
            <strong>{formatDateTime(confirmed.startsAt)}</strong>
          </p>
          <div className="cta-row">
            <Link className="btn btn-primary" to="/">
              Voltar ao início
            </Link>
            <button
              className="btn btn-ghost"
              type="button"
              onClick={() => {
                setConfirmed(null)
                setStartsAt(null)
                setStep(1)
              }}
            >
              Novo agendamento
            </button>
          </div>
        </div>
      ) : null}

      {error ? <p className="error">{error}</p> : null}

      <div className="panel">
        <h2 className="section-title" style={{ fontSize: '1.35rem' }}>
          Meus horários
        </h2>
        {mine.length === 0 ? (
          <p className="muted">Nenhum agendamento ativo.</p>
        ) : (
          <div className="list">
            {mine.map((item) => (
              <div className="list-item" key={item.id}>
                <div>
                  <strong>
                    {item.serviceName} · {item.barberName}
                  </strong>
                  <div className="muted">{formatDateTime(item.startsAt)}</div>
                </div>
                <button
                  className="btn btn-danger"
                  type="button"
                  onClick={() => cancel(item.id)}
                >
                  Cancelar
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
