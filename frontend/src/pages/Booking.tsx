import { useEffect, useMemo, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import {
  api,
  type Appointment,
  type Barber,
  type ServiceOffering,
  type Slot,
} from '../api'
import { useAuth } from '../auth'
import { BrandHero } from '../components/BrandHero'
import { ClientShell } from '../components/ClientShell'
import {
  IconCalendar,
  IconChevron,
  IconClose,
  IconInfo,
  IconScissors,
  IconUser,
} from '../components/Icons'

type Picker = 'barber' | 'service' | 'datetime' | null
type DayPeriod = 'manha' | 'tarde' | 'noite'

function todayIso() {
  const d = new Date()
  const offset = d.getTimezoneOffset()
  const local = new Date(d.getTime() - offset * 60_000)
  return local.toISOString().slice(0, 10)
}

function formatTime(value: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))
}

function formatDateLabel(value: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  }).format(new Date(`${value}T12:00:00`))
}

function formatMoney(value: number) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value)
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(value))
}

function monthLabel(year: number, month: number) {
  const label = new Intl.DateTimeFormat('pt-BR', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(year, month, 1))
  return label.charAt(0).toUpperCase() + label.slice(1)
}

function daysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate()
}

function startWeekday(year: number, month: number) {
  const day = new Date(year, month, 1).getDay()
  return day === 0 ? 6 : day - 1
}

function slotPeriod(startsAt: string): DayPeriod {
  const hour = new Date(startsAt).getHours()
  if (hour < 12) return 'manha'
  if (hour < 18) return 'tarde'
  return 'noite'
}

export function Booking() {
  const { barberId: barberIdParam } = useParams()
  const navigate = useNavigate()
  const { auth } = useAuth()
  const routeBarberId = barberIdParam ? Number(barberIdParam) : null
  const hasBarberRoute = routeBarberId != null && Number.isFinite(routeBarberId)

  const [barbers, setBarbers] = useState<Barber[]>([])
  const [services, setServices] = useState<ServiceOffering[]>([])
  const [slots, setSlots] = useState<Slot[]>([])
  const [barberId, setBarberId] = useState<number | null>(
    hasBarberRoute ? routeBarberId : null,
  )
  const [serviceId, setServiceId] = useState<number | null>(null)
  const [date, setDate] = useState(todayIso())
  const [startsAt, setStartsAt] = useState<string | null>(null)
  const [picker, setPicker] = useState<Picker>(null)
  const [period, setPeriod] = useState<DayPeriod>('manha')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [confirmed, setConfirmed] = useState<Appointment | null>(null)
  const [viewMonth, setViewMonth] = useState(() => {
    const now = new Date()
    return { year: now.getFullYear(), month: now.getMonth() }
  })

  const selectedBarber = useMemo(
    () => barbers.find((b) => b.id === barberId) ?? null,
    [barbers, barberId],
  )
  const selectedService = useMemo(
    () => services.find((s) => s.id === serviceId) ?? null,
    [services, serviceId],
  )

  const filteredSlots = useMemo(
    () => slots.filter((slot) => slotPeriod(slot.startsAt) === period),
    [slots, period],
  )

  const calendarCells = useMemo(() => {
    const total = daysInMonth(viewMonth.year, viewMonth.month)
    const offset = startWeekday(viewMonth.year, viewMonth.month)
    const cells: Array<{ key: string; iso: string | null; day: number | null }> = []
    for (let i = 0; i < offset; i += 1) {
      cells.push({ key: `pad-${i}`, iso: null, day: null })
    }
    for (let day = 1; day <= total; day += 1) {
      const iso = `${viewMonth.year}-${String(viewMonth.month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
      cells.push({ key: iso, iso, day })
    }
    return cells
  }, [viewMonth])

  useEffect(() => {
    if (!auth || auth.role !== 'CLIENT') return
    setLoading(true)
    Promise.all([api.listBarbers(), api.listServices()])
      .then(([b, s]) => {
        setBarbers(b)
        setServices(s)
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Erro ao carregar dados')
      })
      .finally(() => setLoading(false))
  }, [auth])

  useEffect(() => {
    if (!hasBarberRoute) return
    setBarberId(routeBarberId)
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
    if (!barberId || !serviceId || !date) {
      setSlots([])
      return
    }
    setLoading(true)
    setError(null)
    api
      .listSlots(barberId, serviceId, date)
      .then((next) => {
        setSlots(next)
        setStartsAt((prev) =>
          prev && next.some((slot) => slot.startsAt === prev) ? prev : null,
        )
      })
      .catch((err: unknown) => {
        setSlots([])
        setError(err instanceof Error ? err.message : 'Erro ao buscar horários')
      })
      .finally(() => setLoading(false))
  }, [barberId, serviceId, date])

  if (!auth) return <Navigate to="/login" replace />
  if (auth.role !== 'CLIENT') return <Navigate to="/barbeiro/agenda" replace />

  const token = auth.token
  const canBook = Boolean(barberId && serviceId && startsAt)
  const dateTimeLabel =
    startsAt && date
      ? `${formatDateLabel(date)} · ${formatTime(startsAt)}`
      : null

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
      setStartsAt(null)
      setServiceId(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível confirmar')
    } finally {
      setLoading(false)
    }
  }

  function shiftMonth(delta: number) {
    setViewMonth((prev) => {
      const next = new Date(prev.year, prev.month + delta, 1)
      return { year: next.getFullYear(), month: next.getMonth() }
    })
  }

  return (
    <ClientShell>
      <section className="book-screen">
        <BrandHero />

        <div className="book-copy">
          <h1 className="book-title">
            Agende <em>seu horário</em>
          </h1>
          <p>Escolha o barbeiro, o serviço e o horário que preferir.</p>
        </div>

        <div className="selector-stack">
          <button
            type="button"
            className="selector-row"
            onClick={() => setPicker('barber')}
          >
            <IconUser className="selector-icon" />
            <span>{selectedBarber?.name ?? 'Selecionar barbeiro'}</span>
            <IconChevron className="selector-chevron" />
          </button>

          <button
            type="button"
            className="selector-row"
            onClick={() => setPicker('service')}
          >
            <IconScissors className="selector-icon" />
            <span>
              {selectedService
                ? `${selectedService.name} · ${formatMoney(selectedService.price)}`
                : 'Selecionar serviço'}
            </span>
            <IconChevron className="selector-chevron" />
          </button>

          <button
            type="button"
            className="selector-row"
            onClick={() => {
              if (!barberId || !serviceId) {
                setError('Escolha barbeiro e serviço antes da data.')
                return
              }
              setError(null)
              setPicker('datetime')
            }}
          >
            <IconCalendar className="selector-icon" />
            <span>{dateTimeLabel ?? 'Selecionar data e hora'}</span>
            <IconChevron className="selector-chevron" />
          </button>
        </div>

        {error ? <p className="error book-error">{error}</p> : null}

        <button
          type="button"
          className="btn btn-cta"
          disabled={!canBook || loading}
          onClick={confirm}
        >
          {loading ? 'Agendando…' : 'Agendar'}
        </button>
      </section>

      {picker === 'barber' ? (
        <div className="sheet" role="dialog" aria-modal="true" aria-label="Barbeiro">
          <div className="sheet-panel">
            <header className="sheet-head">
              <h2>Selecionar barbeiro</h2>
              <button type="button" className="icon-btn" onClick={() => setPicker(null)}>
                <IconClose />
              </button>
            </header>
            <div className="sheet-list">
              {barbers.map((barber) => (
                <button
                  key={barber.id}
                  type="button"
                  className={`sheet-option ${barberId === barber.id ? 'active' : ''}`}
                  onClick={() => {
                    setBarberId(barber.id)
                    setStartsAt(null)
                    setConfirmed(null)
                    setPicker(null)
                    navigate(`/agendar/${barber.id}`, { replace: true })
                  }}
                >
                  {barber.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {picker === 'service' ? (
        <div className="sheet" role="dialog" aria-modal="true" aria-label="Serviço">
          <div className="sheet-panel">
            <header className="sheet-head">
              <h2>Selecionar serviço</h2>
              <button type="button" className="icon-btn" onClick={() => setPicker(null)}>
                <IconClose />
              </button>
            </header>
            <div className="sheet-list">
              {services.map((service) => (
                <button
                  key={service.id}
                  type="button"
                  className={`sheet-option ${serviceId === service.id ? 'active' : ''}`}
                  onClick={() => {
                    setServiceId(service.id)
                    setStartsAt(null)
                    setConfirmed(null)
                    setPicker(null)
                  }}
                >
                  <strong>{service.name}</strong>
                  <span>
                    {service.durationMinutes} min · {formatMoney(service.price)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {picker === 'datetime' ? (
        <div className="sheet" role="dialog" aria-modal="true" aria-label="Data e hora">
          <div className="sheet-panel sheet-wide">
            <header className="sheet-head">
              <h2>Data do agendamento</h2>
              <button type="button" className="icon-btn" onClick={() => setPicker(null)}>
                <IconClose />
              </button>
            </header>

            <div className="cal-nav">
              <button type="button" className="icon-btn gold" onClick={() => shiftMonth(-1)}>
                ‹
              </button>
              <strong>{monthLabel(viewMonth.year, viewMonth.month)}</strong>
              <button type="button" className="icon-btn gold" onClick={() => shiftMonth(1)}>
                ›
              </button>
            </div>

            <div className="cal-weekdays">
              {['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map((label) => (
                <span key={label}>{label}</span>
              ))}
            </div>
            <div className="cal-grid">
              {calendarCells.map((cell) =>
                cell.iso ? (
                  <button
                    key={cell.key}
                    type="button"
                    className={`cal-day ${date === cell.iso ? 'active' : ''}`}
                    disabled={cell.iso < todayIso()}
                    onClick={() => {
                      setDate(cell.iso!)
                      setStartsAt(null)
                    }}
                  >
                    {cell.day}
                  </button>
                ) : (
                  <span key={cell.key} />
                ),
              )}
            </div>

            <div className="info-callout">
              <IconInfo />
              <p>Os agendamentos devem ser realizados com pelo menos 30 minutos de antecedência.</p>
            </div>

            <h3 className="sheet-subtitle">Escolha o melhor horário</h3>
            <div className="period-row">
              {(
                [
                  ['manha', 'Manhã'],
                  ['tarde', 'Tarde'],
                  ['noite', 'Noite'],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  className={`period-btn ${period === value ? 'active' : ''}`}
                  onClick={() => setPeriod(value)}
                >
                  {label}
                </button>
              ))}
            </div>

            {loading ? <p className="muted center">Carregando horários…</p> : null}
            {!loading && filteredSlots.length === 0 ? (
              <p className="muted center">Nenhum horário neste período.</p>
            ) : null}

            <div className="slot-grid">
              {filteredSlots.map((slot) => (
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

            <button
              type="button"
              className="btn btn-primary full"
              disabled={!startsAt}
              onClick={() => setPicker(null)}
            >
              Selecionar
            </button>
          </div>
        </div>
      ) : null}

      {confirmed ? (
        <div className="sheet" role="dialog" aria-modal="true" aria-label="Confirmado">
          <div className="sheet-panel success-panel">
            <header className="sheet-head">
              <h2>Agendamento confirmado</h2>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setConfirmed(null)}
              >
                <IconClose />
              </button>
            </header>
            <p>
              {confirmed.serviceName} com {confirmed.barberName}
              <br />
              <strong>{formatDateTime(confirmed.startsAt)}</strong>
            </p>
            <div className="cta-row">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => navigate('/historico')}
              >
                Ver histórico
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setConfirmed(null)}
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </ClientShell>
  )
}
