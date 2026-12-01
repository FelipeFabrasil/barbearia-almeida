import { useEffect, useMemo, useState } from 'react'
import { Navigate } from 'react-router-dom'
import {
  api,
  type Appointment,
  type BlockedPeriod,
  type DayOfWeek,
  type WeeklyHour,
} from '../api'
import { useAuth } from '../auth'

const DAY_ORDER: DayOfWeek[] = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
  'SUNDAY',
]

const DAY_LABELS: Record<DayOfWeek, string> = {
  MONDAY: 'Segunda',
  TUESDAY: 'Terça',
  WEDNESDAY: 'Quarta',
  THURSDAY: 'Quinta',
  FRIDAY: 'Sexta',
  SATURDAY: 'Sábado',
  SUNDAY: 'Domingo',
}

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

function toTimeInput(value: string | null | undefined) {
  if (!value) return ''
  return value.slice(0, 5)
}

function toLocalDateTime(date: string, time: string) {
  return `${date}T${time.length === 5 ? `${time}:00` : time}`
}

function emptyDay(dayOfWeek: DayOfWeek): WeeklyHour {
  return {
    dayOfWeek,
    active: dayOfWeek !== 'SUNDAY',
    workStart: '08:00',
    workEnd: '18:00',
    lunchStart: dayOfWeek === 'SUNDAY' ? null : '12:00',
    lunchEnd: dayOfWeek === 'SUNDAY' ? null : '13:00',
  }
}

function normalizeSchedule(days: WeeklyHour[]): WeeklyHour[] {
  const byDay = new Map(days.map((day) => [day.dayOfWeek, day]))
  return DAY_ORDER.map((dayOfWeek) => {
    const existing = byDay.get(dayOfWeek)
    if (!existing) return emptyDay(dayOfWeek)
    return {
      ...existing,
      workStart: toTimeInput(existing.workStart),
      workEnd: toTimeInput(existing.workEnd),
      lunchStart: existing.lunchStart ? toTimeInput(existing.lunchStart) : null,
      lunchEnd: existing.lunchEnd ? toTimeInput(existing.lunchEnd) : null,
    }
  })
}

type Tab = 'agenda' | 'schedule' | 'blocks'

export function BarberAgenda() {
  const { auth } = useAuth()
  const range = useMemo(() => {
    const from = new Date()
    const to = new Date()
    to.setDate(to.getDate() + 6)
    return { from: isoDate(from), to: isoDate(to) }
  }, [])
  const blockRange = useMemo(() => {
    const from = new Date()
    const to = new Date()
    to.setDate(to.getDate() + 30)
    return { from: isoDate(from), to: isoDate(to) }
  }, [])

  const [tab, setTab] = useState<Tab>('agenda')
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [agendaBarberName, setAgendaBarberName] = useState<string | null>(null)
  const [schedule, setSchedule] = useState<WeeklyHour[]>([])
  const [blocks, setBlocks] = useState<BlockedPeriod[]>([])
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [blockDate, setBlockDate] = useState(isoDate(new Date()))
  const [blockStart, setBlockStart] = useState('14:00')
  const [blockEnd, setBlockEnd] = useState('15:00')
  const [blockReason, setBlockReason] = useState('')

  useEffect(() => {
    if (!auth || auth.role !== 'BARBER') return
    setLoading(true)
    setError(null)
    Promise.all([
      api.barberAgenda(auth.token, range.from, range.to),
      api.getBarberSchedule(auth.token),
      api.listBarberBlocks(auth.token, blockRange.from, blockRange.to),
    ])
      .then(([agenda, scheduleData, blocksData]) => {
        setAgendaBarberName(agenda.barberName)
        setAppointments(
          agenda.appointments.filter((item) => item.barberId === agenda.barberId),
        )
        setSchedule(normalizeSchedule(scheduleData.days))
        setBlocks(blocksData.blocks)
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Erro ao carregar painel')
      })
      .finally(() => setLoading(false))
  }, [auth, range.from, range.to, blockRange.from, blockRange.to])

  if (!auth) return <Navigate to="/barbeiro/login" replace />
  if (auth.role !== 'BARBER') return <Navigate to="/agendar" replace />

  function updateDay(dayOfWeek: DayOfWeek, patch: Partial<WeeklyHour>) {
    setSchedule((prev) =>
      prev.map((day) => (day.dayOfWeek === dayOfWeek ? { ...day, ...patch } : day)),
    )
  }

  async function saveSchedule() {
    setSaving(true)
    setError(null)
    setSuccess(null)
    try {
      const payload = schedule.map((day) => ({
        ...day,
        workStart: toTimeInput(day.workStart),
        workEnd: toTimeInput(day.workEnd),
        lunchStart: day.lunchStart ? toTimeInput(day.lunchStart) : null,
        lunchEnd: day.lunchEnd ? toTimeInput(day.lunchEnd) : null,
      }))
      const updated = await api.updateBarberSchedule(auth!.token, payload)
      setSchedule(normalizeSchedule(updated.days))
      setSuccess('Grade semanal salva.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao salvar horários')
    } finally {
      setSaving(false)
    }
  }

  async function createBlock() {
    setSaving(true)
    setError(null)
    setSuccess(null)
    try {
      const created = await api.createBarberBlock(auth!.token, {
        startsAt: toLocalDateTime(blockDate, blockStart),
        endsAt: toLocalDateTime(blockDate, blockEnd),
        reason: blockReason.trim() || undefined,
      })
      setBlocks((prev) =>
        [...prev, created].sort(
          (a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime(),
        ),
      )
      setBlockReason('')
      setSuccess('Horário bloqueado.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao bloquear horário')
    } finally {
      setSaving(false)
    }
  }

  async function removeBlock(id: number) {
    setSaving(true)
    setError(null)
    setSuccess(null)
    try {
      await api.deleteBarberBlock(auth!.token, id)
      setBlocks((prev) => prev.filter((block) => block.id !== id))
      setSuccess('Bloqueio removido.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao remover bloqueio')
    } finally {
      setSaving(false)
    }
  }

  async function markAttended(id: number) {
    setSaving(true)
    setError(null)
    setSuccess(null)
    try {
      const updated = await api.completeAppointment(auth!.token, id)
      setAppointments((prev) =>
        prev.map((item) => (item.id === id ? updated : item)),
      )
      setSuccess('Cliente marcado como atendido.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao marcar atendimento')
    } finally {
      setSaving(false)
    }
  }

  async function undoAttended(id: number) {
    setSaving(true)
    setError(null)
    setSuccess(null)
    try {
      const updated = await api.reopenAppointment(auth!.token, id)
      setAppointments((prev) =>
        prev.map((item) => (item.id === id ? updated : item)),
      )
      setSuccess('Atendimento reaberto na agenda.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao reabrir atendimento')
    } finally {
      setSaving(false)
    }
  }

  const displayName = agendaBarberName ?? auth.fullName
  const pendingCount = appointments.filter((item) => item.status === 'SCHEDULED').length
  const doneCount = appointments.filter((item) => item.status === 'COMPLETED').length

  return (
    <section className="stack">
      <div>
        <h1 className="section-title">Agenda de {displayName}</h1>
        <p className="section-lead">
          Olá, {auth.fullName}. Esta é só a sua agenda — agendamentos, expediente e
          bloqueios dos outros barbeiros não aparecem aqui.
        </p>
      </div>

      <div className="agenda-banner">
        <div>
          <span className="agenda-kicker">Painel exclusivo</span>
          <strong>{displayName}</strong>
        </div>
        <span className="muted">Somente seus horários</span>
      </div>

      <div className="steps">
        <button
          type="button"
          className={`tab-btn ${tab === 'agenda' ? 'on' : ''}`}
          onClick={() => setTab('agenda')}
        >
          Minha agenda
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'schedule' ? 'on' : ''}`}
          onClick={() => setTab('schedule')}
        >
          Meu expediente
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'blocks' ? 'on' : ''}`}
          onClick={() => setTab('blocks')}
        >
          Meus bloqueios
        </button>
      </div>

      {loading ? <p className="muted">Carregando…</p> : null}
      {error ? <p className="error">{error}</p> : null}
      {success ? <p className="success">{success}</p> : null}

      {tab === 'agenda' ? (
        <div className="panel">
          <p className="muted" style={{ marginTop: 0 }}>
            Seus próximos 7 dias ({range.from} → {range.to}).
            {!loading && appointments.length > 0
              ? ` · ${pendingCount} pendente${pendingCount === 1 ? '' : 's'} · ${doneCount} atendido${doneCount === 1 ? '' : 's'}`
              : null}
          </p>
          <p className="muted">
            Marque cada cliente como atendido depois do horário — assim a agenda vai
            registrando o que já saiu da cadeira.
          </p>
          {!loading && appointments.length === 0 ? (
            <p className="muted">Nenhum horário marcado neste período.</p>
          ) : null}
          <div className="list">
            {appointments.map((item) => {
              const attended = item.status === 'COMPLETED'
              return (
                <div
                  className={`list-item agenda-appointment ${attended ? 'attended' : ''}`}
                  key={item.id}
                >
                  <div>
                    <div className="agenda-appointment-head">
                      <strong>
                        {formatDateTime(item.startsAt)} · {item.serviceName}
                      </strong>
                      <span className={`status-pill ${attended ? 'done' : 'pending'}`}>
                        {attended ? 'Atendido' : 'Pendente'}
                      </span>
                    </div>
                    <div className="muted">
                      {item.clientName} · {item.clientPhone}
                    </div>
                  </div>
                  {attended ? (
                    <button
                      className="btn btn-ghost"
                      type="button"
                      disabled={saving}
                      onClick={() => undoAttended(item.id)}
                    >
                      Desfazer
                    </button>
                  ) : (
                    <button
                      className="btn btn-primary"
                      type="button"
                      disabled={saving}
                      onClick={() => markAttended(item.id)}
                    >
                      Atendido
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      ) : null}

      {tab === 'schedule' ? (
        <div className="panel stack">
          <p className="muted" style={{ marginTop: 0 }}>
            Configure o expediente da sua agenda. Clientes que abrirem a agenda de{' '}
            {displayName} só veem horários desta grade.
          </p>
          <div className="schedule-list">
            {schedule.map((day) => (
              <div className="schedule-row" key={day.dayOfWeek}>
                <label className="day-toggle">
                  <input
                    type="checkbox"
                    checked={day.active}
                    onChange={(e) =>
                      updateDay(day.dayOfWeek, { active: e.target.checked })
                    }
                  />
                  <strong>{DAY_LABELS[day.dayOfWeek]}</strong>
                </label>
                <div className={`schedule-fields ${day.active ? '' : 'disabled'}`}>
                  <label>
                    Entrada
                    <input
                      type="time"
                      value={toTimeInput(day.workStart)}
                      disabled={!day.active}
                      onChange={(e) =>
                        updateDay(day.dayOfWeek, { workStart: e.target.value })
                      }
                    />
                  </label>
                  <label>
                    Saída
                    <input
                      type="time"
                      value={toTimeInput(day.workEnd)}
                      disabled={!day.active}
                      onChange={(e) =>
                        updateDay(day.dayOfWeek, { workEnd: e.target.value })
                      }
                    />
                  </label>
                  <label>
                    Almoço início
                    <input
                      type="time"
                      value={toTimeInput(day.lunchStart)}
                      disabled={!day.active}
                      onChange={(e) =>
                        updateDay(day.dayOfWeek, {
                          lunchStart: e.target.value || null,
                        })
                      }
                    />
                  </label>
                  <label>
                    Almoço fim
                    <input
                      type="time"
                      value={toTimeInput(day.lunchEnd)}
                      disabled={!day.active}
                      onChange={(e) =>
                        updateDay(day.dayOfWeek, {
                          lunchEnd: e.target.value || null,
                        })
                      }
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>
          <div className="cta-row">
            <button
              className="btn btn-primary"
              type="button"
              disabled={saving}
              onClick={saveSchedule}
            >
              Salvar expediente
            </button>
          </div>
        </div>
      ) : null}

      {tab === 'blocks' ? (
        <div className="panel stack">
          <p className="muted" style={{ marginTop: 0 }}>
            Bloqueie um horário só na sua agenda (ex.: terça 14:00–15:00). Ele some apenas
            da agenda de {displayName} para o cliente.
          </p>
          <div className="form-grid schedule-fields">
            <label>
              Data
              <input
                type="date"
                value={blockDate}
                min={isoDate(new Date())}
                onChange={(e) => setBlockDate(e.target.value)}
              />
            </label>
            <label>
              Início
              <input
                type="time"
                value={blockStart}
                onChange={(e) => setBlockStart(e.target.value)}
              />
            </label>
            <label>
              Fim
              <input
                type="time"
                value={blockEnd}
                onChange={(e) => setBlockEnd(e.target.value)}
              />
            </label>
            <label>
              Motivo (opcional)
              <input
                type="text"
                value={blockReason}
                placeholder="Ex.: compromisso"
                onChange={(e) => setBlockReason(e.target.value)}
              />
            </label>
          </div>
          <div className="cta-row">
            <button
              className="btn btn-primary"
              type="button"
              disabled={saving}
              onClick={createBlock}
            >
              Bloquear horário
            </button>
          </div>

          <div className="list">
            {blocks.length === 0 ? (
              <p className="muted">Nenhum bloqueio nos próximos 30 dias.</p>
            ) : null}
            {blocks.map((block) => (
              <div className="list-item" key={block.id}>
                <div>
                  <strong>
                    {formatDateTime(block.startsAt)} → {formatDateTime(block.endsAt)}
                  </strong>
                  {block.reason ? <div className="muted">{block.reason}</div> : null}
                </div>
                <button
                  className="btn btn-danger"
                  type="button"
                  disabled={saving}
                  onClick={() => removeBlock(block.id)}
                >
                  Desbloquear
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  )
}
