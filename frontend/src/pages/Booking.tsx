import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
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

function groupByBarber(appointments: Appointment[]) {
  const groups = new Map<number, { barberName: string; items: Appointment[] }>()
  for (const item of appointments) {
    const existing = groups.get(item.barberId)
    if (existing) {
      existing.items.push(item)
    } else {
      groups.set(item.barberId, { barberName: item.barberName, items: [item] })
    }
  }
  return [...groups.entries()].map(([barberId, group]) => ({
    barberId,
    barberName: group.barberName,
    items: group.items,
  }))
}

export function Booking() {
  const { barberId: barberIdParam } = useParams()
  const navigate = useNavigate()
  const { auth } = useAuth()
  const routeBarberId = barberIdParam ? Number(barberIdParam) : null
  const hasBarberRoute = routeBarberId != null && Number.isFinite(routeBarberId)

  const [step, setStep] = useState(hasBarberRoute ? 2 : 1)
  const [barbers, setBarbers] = useState<Barber[]>([])
  const [services, setServices] = useState<ServiceOffering[]>([])
  const [slots, setSlots] = useState<Slot[]>([])
  const [mine, setMine] = useState<Appointment[]>([])
  const [barberId, setBarberId] = useState<number | null>(
    hasBarberRoute ? routeBarberId : null,
  )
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
  const activeBarberId = selectedBarber?.id ?? (hasBarberRoute ? routeBarberId : null)
  const inBarberAgenda = activeBarberId != null

  const mineForAgenda = useMemo(() => {
    if (!activeBarberId) return mine
    return mine.filter((item) => item.barberId === activeBarberId)
  }, [mine, activeBarberId])

  const mineGrouped = useMemo(() => groupByBarber(mine), [mine])

  useEffect(() => {
    if (!auth || auth.role !== 'CLIENT') return
    setLoading(true)
    Promise.all([api.listBarbers(), api.listServices(), api.myAppointments(auth.token)])
      .then(([b, s, a]) => {
        setBarbers(b)
        setServices(s)
        setMine(a)
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Erro ao carregar dados')
      })
      .finally(() => setLoading(false))
  }, [auth])

  useEffect(() => {
    if (!hasBarberRoute) {
      setBarberId(null)
      setStep(1)
      setStartsAt(null)
      setConfirmed(null)
      return
    }
    setBarberId(routeBarberId)
    setStep((prev) => (prev === 1 ? 2 : prev))
    setStartsAt(null)
    setConfirmed(null)
  }, [hasBarberRoute, routeBarberId])

  useEffect(() => {
    if (!hasBarberRoute || !routeBarberId || barbers.length === 0) return
    const exists = barbers.some((b) => b.id === routeBarberId)
    if (!exists) {
      setError('Agenda deste barbeiro não encontrada.')
      navigate('/agendar', { replace: true })
    }
  }, [hasBarberRoute, routeBarberId, barbers, navigate])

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

  function openBarberAgenda(id: number) {
    setBarberId(id)
    setServiceId(null)
    setStartsAt(null)
    setConfirmed(null)
    setStep(2)
    navigate(`/agendar/${id}`)
  }

  const agendaName = selectedBarber?.name ?? '…'

  return (
    <section className="stack">
      <div>
        <h1 className="section-title">
          {inBarberAgenda ? `Agenda de ${agendaName}` : 'Agendas'}
        </h1>
        <p className="section-lead">
          {inBarberAgenda
            ? `Olá, ${clientName}. Você está na agenda de ${agendaName} — horários só deste barbeiro.`
            : `Olá, ${clientName}. Cada barbeiro tem a própria agenda. Escolha uma para ver horários.`}
        </p>
      </div>

      {inBarberAgenda ? (
        <div className="agenda-banner">
          <div>
            <span className="agenda-kicker">Agenda exclusiva</span>
            <strong>{agendaName}</strong>
          </div>
          <Link className="btn btn-ghost" to="/agendar">
            Trocar barbeiro
          </Link>
        </div>
      ) : null}

      {inBarberAgenda ? (
        <div className="steps">
          <span className={step === 2 ? 'on' : ''}>1. Serviço e data</span>
          <span className={step === 3 ? 'on' : ''}>2. Horário</span>
          <span className={step === 4 ? 'on' : ''}>3. Confirmação</span>
        </div>
      ) : null}

      {!inBarberAgenda ? (
        <div className="panel stack">
          <p className="muted" style={{ marginTop: 0 }}>
            As agendas não se misturam: ao abrir uma, você só vê slots daquele barbeiro.
          </p>
          {loading && barbers.length === 0 ? (
            <p className="muted">Carregando agendas…</p>
          ) : (
            <div className="choice-grid">
              {barbers.map((barber) => (
                <button
                  key={barber.id}
                  type="button"
                  className="choice"
                  onClick={() => openBarberAgenda(barber.id)}
                >
                  <strong>Agenda de {barber.name}</strong>
                  <span>Ver horários e marcar só com este barbeiro</span>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {inBarberAgenda && selectedBarber && step === 2 ? (
        <div className="panel stack">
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
            <Link className="btn btn-ghost" to="/agendar">
              Outra agenda
            </Link>
            <button
              className="btn btn-primary"
              type="button"
              disabled={!serviceId}
              onClick={() => setStep(3)}
            >
              Ver horários de {selectedBarber.name}
            </button>
          </div>
        </div>
      ) : null}

      {inBarberAgenda && selectedBarber && step === 3 ? (
        <div className="panel stack">
          <p className="muted">
            Agenda de {selectedBarber.name} · {selectedService?.name} · {date}
          </p>
          {loading ? <p className="muted">Carregando horários…</p> : null}
          {!loading && slots.length === 0 ? (
            <p className="muted">Nenhum horário disponível neste dia nesta agenda.</p>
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
              Confirmar na agenda de {selectedBarber.name}
            </button>
          </div>
        </div>
      ) : null}

      {inBarberAgenda && selectedBarber && step === 4 && confirmed ? (
        <div className="panel stack">
          <p className="success">Agendamento confirmado nesta agenda.</p>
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
                setStep(2)
              }}
            >
              Novo horário nesta agenda
            </button>
            <Link className="btn btn-ghost" to="/agendar">
              Outra agenda
            </Link>
          </div>
        </div>
      ) : null}

      {error ? <p className="error">{error}</p> : null}

      <div className="panel">
        <h2 className="section-title" style={{ fontSize: '1.35rem' }}>
          {inBarberAgenda
            ? `Meus horários com ${agendaName}`
            : 'Meus horários por agenda'}
        </h2>
        {inBarberAgenda ? (
          mineForAgenda.length === 0 ? (
            <p className="muted">Nenhum agendamento ativo nesta agenda.</p>
          ) : (
            <div className="list">
              {mineForAgenda.map((item) => (
                <div className="list-item" key={item.id}>
                  <div>
                    <strong>{item.serviceName}</strong>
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
          )
        ) : mineGrouped.length === 0 ? (
          <p className="muted">Nenhum agendamento ativo.</p>
        ) : (
          <div className="stack">
            {mineGrouped.map((group) => (
              <div className="agenda-group" key={group.barberId}>
                <div className="agenda-group-head">
                  <strong>Agenda de {group.barberName}</strong>
                  <Link className="btn btn-ghost" to={`/agendar/${group.barberId}`}>
                    Abrir agenda
                  </Link>
                </div>
                <div className="list">
                  {group.items.map((item) => (
                    <div className="list-item" key={item.id}>
                      <div>
                        <strong>{item.serviceName}</strong>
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
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
