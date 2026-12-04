import type {
  Appointment,
  AuthResponse,
  Barber,
  BlockedPeriod,
  ServiceOffering,
  Slot,
  WeeklyHour,
} from './api'

export const DEMO_MODE_KEY = 'barbearia-almeida-demo-mode'
export const DEMO_MODE_EVENT = 'barbearia-almeida-demo-mode'

const DEMO_APPOINTMENTS_KEY = 'barbearia-almeida-demo-appointments'
const DEMO_BLOCKS_KEY = 'barbearia-almeida-demo-blocks'
const DEMO_SCHEDULE_KEY = 'barbearia-almeida-demo-schedules'
const DEMO_USERS_KEY = 'barbearia-almeida-demo-users'

export const DEMO_BARBERS: Barber[] = [
  { id: 1, name: 'Wesley' },
  { id: 2, name: 'Bruno' },
]

export const DEMO_SERVICES: ServiceOffering[] = [
  { id: 1, code: 'CORTE', name: 'Corte', durationMinutes: 30, price: 45 },
  { id: 2, code: 'BARBA', name: 'Barba', durationMinutes: 30, price: 35 },
  { id: 3, code: 'CORTE_BARBA', name: 'Corte + Barba', durationMinutes: 60, price: 70 },
]

const DEFAULT_SCHEDULE: WeeklyHour[] = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
  'SUNDAY',
].map((dayOfWeek) => ({
  dayOfWeek: dayOfWeek as WeeklyHour['dayOfWeek'],
  active: dayOfWeek !== 'SUNDAY',
  workStart: '08:00',
  workEnd: '18:00',
  lunchStart: dayOfWeek === 'SUNDAY' ? null : '12:00',
  lunchEnd: dayOfWeek === 'SUNDAY' ? null : '13:00',
}))

type DemoUser = {
  phone: string | null
  loginNumber: string | null
  fullName: string
  password: string
  role: 'CLIENT' | 'BARBER'
  userId: number
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function writeJson(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value))
}

function defaultBarberLoginNumber(userId: number): string {
  if (userId === 1) return '1001'
  if (userId === 2) return '1002'
  return String(1000 + userId).slice(0, 6)
}

function canonicalBarberName(loginNumber: string, userId: number): string | null {
  if (loginNumber === '1001' || userId === 1) return 'Wesley'
  if (loginNumber === '1002' || userId === 2) return 'Bruno'
  return null
}

/** Migra seed antigo (e-mail/nomes) e garante loginNumber nos barbeiros. */
function normalizeDemoUsers(users: Array<DemoUser & { email?: string | null }>): DemoUser[] {
  let changed = false
  const next = users.map((raw) => {
    if (raw.role === 'BARBER') {
      const fromEmail =
        raw.email === 'ricardo@barbeariaalmeida.com'
          ? '1002'
          : raw.email === 'almeida@barbeariaalmeida.com'
            ? '1001'
            : null
      const loginNumber =
        raw.loginNumber?.replace(/\D/g, '') ||
        fromEmail ||
        defaultBarberLoginNumber(raw.userId)
      const fullName = canonicalBarberName(loginNumber, raw.userId) ?? raw.fullName
      if (
        raw.loginNumber !== loginNumber ||
        raw.phone != null ||
        raw.email != null ||
        raw.fullName !== fullName
      ) {
        changed = true
      }
      return {
        phone: null,
        loginNumber,
        fullName,
        password: raw.password,
        role: 'BARBER' as const,
        userId: raw.userId,
      }
    }
    const phone = raw.phone ?? null
    if (raw.loginNumber != null || raw.email != null || raw.phone !== phone) changed = true
    return {
      phone,
      loginNumber: null,
      fullName: raw.fullName,
      password: raw.password,
      role: 'CLIENT' as const,
      userId: raw.userId,
    }
  })
  if (changed) writeJson(DEMO_USERS_KEY, next)
  return next
}

function seedUsers(): DemoUser[] {
  const existing = readJson<Array<DemoUser & { email?: string | null }>>(DEMO_USERS_KEY, [])
  if (existing.length > 0) return normalizeDemoUsers(existing)
  const seeded: DemoUser[] = [
    {
      phone: '11999990000',
      loginNumber: null,
      fullName: 'Cliente Demo',
      password: 'cliente123',
      role: 'CLIENT',
      userId: 100,
    },
    {
      phone: null,
      loginNumber: '1001',
      fullName: 'Wesley',
      password: 'barbeiro123',
      role: 'BARBER',
      userId: 1,
    },
    {
      phone: null,
      loginNumber: '1002',
      fullName: 'Bruno',
      password: 'barbeiro123',
      role: 'BARBER',
      userId: 2,
    },
  ]
  writeJson(DEMO_USERS_KEY, seeded)
  return seeded
}

function authFromUser(user: DemoUser): AuthResponse {
  return {
    token: `demo-${user.role.toLowerCase()}-${user.userId}`,
    role: user.role,
    userId: user.userId,
    fullName: user.fullName,
    phone: user.phone,
    loginNumber: user.loginNumber,
  }
}

function parseDemoToken(token: string): DemoUser | null {
  const users = seedUsers()
  const match = /^demo-(client|barber)-(\d+)$/.exec(token)
  if (!match) return null
  const role = match[1] === 'client' ? 'CLIENT' : 'BARBER'
  const userId = Number(match[2])
  return users.find((user) => user.role === role && user.userId === userId) ?? null
}

function nextId(items: { id: number }[]) {
  return items.reduce((max, item) => Math.max(max, item.id), 0) + 1
}

function pad(n: number) {
  return String(n).padStart(2, '0')
}

function dateParts(date: string) {
  const [y, m, d] = date.split('-').map(Number)
  return { y, m, d }
}

function localIso(date: string, hour: number, minute: number) {
  const { y, m, d } = dateParts(date)
  return `${y}-${pad(m)}-${pad(d)}T${pad(hour)}:${pad(minute)}:00`
}

function addMinutes(iso: string, minutes: number) {
  const date = new Date(iso)
  date.setMinutes(date.getMinutes() + minutes)
  const offset = date.getTimezoneOffset()
  const local = new Date(date.getTime() - offset * 60_000)
  return local.toISOString().slice(0, 19)
}

function weekdayOf(date: string): WeeklyHour['dayOfWeek'] {
  const { y, m, d } = dateParts(date)
  const day = new Date(y, m - 1, d).getDay()
  return (
    ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'] as const
  )[day]
}

function getSchedules(): Record<string, WeeklyHour[]> {
  return readJson<Record<string, WeeklyHour[]>>(DEMO_SCHEDULE_KEY, {})
}

function scheduleFor(barberId: number): WeeklyHour[] {
  const all = getSchedules()
  const key = String(barberId)
  if (!all[key]) {
    all[key] = DEFAULT_SCHEDULE.map((day) => ({ ...day }))
    writeJson(DEMO_SCHEDULE_KEY, all)
  }
  return all[key]
}

const DEMO_SEED_FLAG = 'barbearia-almeida-demo-seed-attended-v1'

function isoDayOffset(daysFromToday: number) {
  const d = new Date()
  d.setDate(d.getDate() + daysFromToday)
  const offset = d.getTimezoneOffset()
  const local = new Date(d.getTime() - offset * 60_000)
  return local.toISOString().slice(0, 10)
}

function seedAppointments(): Appointment[] {
  const day0 = isoDayOffset(0)
  const day1 = isoDayOffset(1)
  return [
    {
      id: 9001,
      barberId: 1,
      barberName: 'Wesley',
      serviceId: 1,
      serviceName: 'Corte',
      startsAt: localIso(day0, 9, 0),
      endsAt: localIso(day0, 9, 30),
      status: 'COMPLETED',
      clientName: 'João Silva',
      clientPhone: '11988887771',
    },
    {
      id: 9002,
      barberId: 1,
      barberName: 'Wesley',
      serviceId: 3,
      serviceName: 'Corte + Barba',
      startsAt: localIso(day0, 10, 0),
      endsAt: localIso(day0, 11, 0),
      status: 'SCHEDULED',
      clientName: 'Carlos Mendes',
      clientPhone: '11988887772',
    },
    {
      id: 9003,
      barberId: 1,
      barberName: 'Wesley',
      serviceId: 2,
      serviceName: 'Barba',
      startsAt: localIso(day0, 14, 0),
      endsAt: localIso(day0, 14, 30),
      status: 'SCHEDULED',
      clientName: 'Pedro Alves',
      clientPhone: '11988887773',
    },
    {
      id: 9004,
      barberId: 1,
      barberName: 'Wesley',
      serviceId: 1,
      serviceName: 'Corte',
      startsAt: localIso(day1, 11, 0),
      endsAt: localIso(day1, 11, 30),
      status: 'SCHEDULED',
      clientName: 'Lucas Souza',
      clientPhone: '11988887774',
    },
    {
      id: 9005,
      barberId: 2,
      barberName: 'Bruno',
      serviceId: 1,
      serviceName: 'Corte',
      startsAt: localIso(day0, 9, 30),
      endsAt: localIso(day0, 10, 0),
      status: 'SCHEDULED',
      clientName: 'Rafael Costa',
      clientPhone: '11988887775',
    },
    {
      id: 9006,
      barberId: 2,
      barberName: 'Bruno',
      serviceId: 3,
      serviceName: 'Corte + Barba',
      startsAt: localIso(day0, 15, 0),
      endsAt: localIso(day0, 16, 0),
      status: 'COMPLETED',
      clientName: 'Bruno Lima',
      clientPhone: '11988887776',
    },
  ]
}

function normalizeAppointmentBarberNames(items: Appointment[]): Appointment[] {
  let changed = false
  const next = items.map((item) => {
    const barberName =
      item.barberId === 1 ? 'Wesley' : item.barberId === 2 ? 'Bruno' : item.barberName
    if (barberName !== item.barberName) {
      changed = true
      return { ...item, barberName }
    }
    return item
  })
  if (changed) writeJson(DEMO_APPOINTMENTS_KEY, next)
  return next
}

function getAppointments(): Appointment[] {
  const existing = normalizeAppointmentBarberNames(
    readJson<Appointment[]>(DEMO_APPOINTMENTS_KEY, []),
  )
  try {
    if (localStorage.getItem(DEMO_SEED_FLAG) === '1') return existing
  } catch {
    /* ignore */
  }
  const seeded = seedAppointments()
  const byId = new Map(existing.map((item) => [item.id, item]))
  for (const item of seeded) {
    if (!byId.has(item.id)) byId.set(item.id, item)
  }
  const merged = normalizeAppointmentBarberNames(
    [...byId.values()].sort(
      (a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime(),
    ),
  )
  writeJson(DEMO_APPOINTMENTS_KEY, merged)
  try {
    localStorage.setItem(DEMO_SEED_FLAG, '1')
  } catch {
    /* ignore */
  }
  return merged
}

type DemoBlockedPeriod = BlockedPeriod & { barberId: number }

function getBlocks(): DemoBlockedPeriod[] {
  return readJson<DemoBlockedPeriod[]>(DEMO_BLOCKS_KEY, [])
}

function toMinutes(value: string) {
  const [h, m] = value.slice(0, 5).split(':').map(Number)
  return h * 60 + m
}

export function isDemoModeEnabled() {
  try {
    return sessionStorage.getItem(DEMO_MODE_KEY) === '1'
  } catch {
    return false
  }
}

export function enableDemoMode() {
  try {
    sessionStorage.setItem(DEMO_MODE_KEY, '1')
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event(DEMO_MODE_EVENT))
}

export function handleDemoRequest<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
): T {
  const method = (options.method ?? 'GET').toUpperCase()
  const body = options.body ? (JSON.parse(String(options.body)) as Record<string, unknown>) : {}
  const url = new URL(path, 'http://demo.local')
  const pathname = url.pathname

  if (pathname === '/api/auth/register' && method === 'POST') {
    const users = seedUsers()
    const phone = String(body.phone ?? '').replace(/\D/g, '')
    if (users.some((user) => user.role === 'CLIENT' && user.phone === phone)) {
      throw new Error('Telefone já cadastrado')
    }
    const user: DemoUser = {
      phone,
      loginNumber: null,
      fullName: String(body.fullName ?? 'Cliente'),
      password: String(body.password ?? ''),
      role: 'CLIENT',
      userId: nextId(users.map((u) => ({ id: u.userId }))),
    }
    users.push(user)
    writeJson(DEMO_USERS_KEY, users)
    return authFromUser(user) as T
  }

  if (pathname === '/api/auth/login' && method === 'POST') {
    const users = seedUsers()
    const digits = String(body.login ?? body.phone ?? '').replace(/\D/g, '')
    const password = String(body.password ?? '')
    if (digits.length > 0 && digits.length <= 6) {
      const user = users.find(
        (item) =>
          item.role === 'BARBER' &&
          item.loginNumber === digits &&
          item.password === password,
      )
      if (!user) throw new Error('Número de login ou senha inválidos')
      return authFromUser(user) as T
    }
    const phone = digits
    let user = users.find(
      (item) => item.role === 'CLIENT' && item.phone === phone && item.password === password,
    )
    if (!user) {
      user = {
        phone: phone || '11999990000',
        loginNumber: null,
        fullName: 'Cliente Demo',
        password: password || 'cliente123',
        role: 'CLIENT',
        userId: 100,
      }
      users.push(user)
      writeJson(DEMO_USERS_KEY, users)
    }
    return authFromUser(user) as T
  }

  if (pathname === '/api/auth/barber/login' && method === 'POST') {
    const users = seedUsers()
    const loginNumber = String(body.loginNumber ?? '').replace(/\D/g, '')
    const password = String(body.password ?? '')
    const user = users.find(
      (item) =>
        item.role === 'BARBER' &&
        item.loginNumber === loginNumber &&
        item.password === password,
    )
    if (!user) throw new Error('Número de login ou senha inválidos')
    return authFromUser(user) as T
  }

  if (pathname === '/api/barbers' && method === 'GET') {
    return DEMO_BARBERS as T
  }

  const barberMatch = /^\/api\/barbers\/(\d+)$/.exec(pathname)
  if (barberMatch && method === 'GET') {
    const barber = DEMO_BARBERS.find((item) => item.id === Number(barberMatch[1]))
    if (!barber) throw new Error('Barbeiro não encontrado')
    return barber as T
  }

  if (pathname === '/api/services' && method === 'GET') {
    return DEMO_SERVICES as T
  }

  const slotsMatch = /^\/api\/barbers\/(\d+)\/slots$/.exec(pathname)
  if (slotsMatch && method === 'GET') {
    const barberId = Number(slotsMatch[1])
    const serviceId = Number(url.searchParams.get('serviceId'))
    const date = url.searchParams.get('date') ?? ''
    const service = DEMO_SERVICES.find((item) => item.id === serviceId)
    if (!service) throw new Error('Serviço não encontrado')

    const day = scheduleFor(barberId).find((item) => item.dayOfWeek === weekdayOf(date))
    if (!day || !day.active) return [] as T

    const workStart = toMinutes(day.workStart)
    const workEnd = toMinutes(day.workEnd)
    const lunchStart = day.lunchStart ? toMinutes(day.lunchStart) : null
    const lunchEnd = day.lunchEnd ? toMinutes(day.lunchEnd) : null
    const duration = service.durationMinutes
    const appointments = getAppointments().filter(
      (item) => item.barberId === barberId && item.status === 'SCHEDULED',
    )
    const blocks = getBlocks()
    const slots: Slot[] = []

    for (let minute = workStart; minute + duration <= workEnd; minute += 30) {
      if (
        lunchStart != null &&
        lunchEnd != null &&
        minute < lunchEnd &&
        minute + duration > lunchStart
      ) {
        continue
      }
      const hour = Math.floor(minute / 60)
      const min = minute % 60
      const startsAt = localIso(date, hour, min)
      const endsAt = addMinutes(startsAt, duration)
      const startMs = new Date(startsAt).getTime()
      const endMs = new Date(endsAt).getTime()
      const busy = appointments.some((item) => {
        const a = new Date(item.startsAt).getTime()
        const b = new Date(item.endsAt).getTime()
        return startMs < b && endMs > a
      })
      const blocked = blocks.some((item) => {
        if (item.barberId !== barberId) return false
        const a = new Date(item.startsAt).getTime()
        const b = new Date(item.endsAt).getTime()
        return startMs < b && endMs > a
      })
      if (!busy && !blocked) slots.push({ startsAt, endsAt })
    }
    return slots as T
  }

  if (pathname === '/api/appointments' && method === 'POST') {
    const user = parseDemoToken(token ?? '')
    if (!user || user.role !== 'CLIENT') throw new Error('Não autorizado')
    const barberId = Number(body.barberId)
    const serviceId = Number(body.serviceId)
    const startsAt = String(body.startsAt)
    const barber = DEMO_BARBERS.find((item) => item.id === barberId)
    const service = DEMO_SERVICES.find((item) => item.id === serviceId)
    if (!barber || !service) throw new Error('Dados inválidos')
    const appointment: Appointment = {
      id: nextId(getAppointments()),
      barberId,
      barberName: barber.name,
      serviceId,
      serviceName: service.name,
      startsAt,
      endsAt: addMinutes(startsAt, service.durationMinutes),
      status: 'SCHEDULED',
      clientName: user.fullName,
      clientPhone: user.phone ?? '',
    }
    const all = [...getAppointments(), appointment]
    writeJson(DEMO_APPOINTMENTS_KEY, all)
    return appointment as T
  }

  if (pathname === '/api/appointments/mine' && method === 'GET') {
    const user = parseDemoToken(token ?? '')
    if (!user || user.role !== 'CLIENT') throw new Error('Não autorizado')
    return getAppointments().filter(
      (item) => item.clientPhone === user.phone && item.status === 'SCHEDULED',
    ) as T
  }

  const cancelMatch = /^\/api\/appointments\/(\d+)\/cancel$/.exec(pathname)
  if (cancelMatch && method === 'POST') {
    const id = Number(cancelMatch[1])
    const all = getAppointments()
    const index = all.findIndex((item) => item.id === id)
    if (index < 0) throw new Error('Agendamento não encontrado')
    all[index] = { ...all[index], status: 'CANCELLED' }
    writeJson(DEMO_APPOINTMENTS_KEY, all)
    return all[index] as T
  }

  if (pathname === '/api/barber/agenda' && method === 'GET') {
    const user = parseDemoToken(token ?? '')
    if (!user || user.role !== 'BARBER') throw new Error('Não autorizado')
    const from = url.searchParams.get('from') ?? ''
    const to = url.searchParams.get('to') ?? ''
    const appointments = getAppointments().filter((item) => {
      if (item.barberId !== user.userId) return false
      if (item.status !== 'SCHEDULED' && item.status !== 'COMPLETED') return false
      const day = item.startsAt.slice(0, 10)
      return day >= from && day <= to
    })
    return {
      barberId: user.userId,
      barberName: user.fullName,
      appointments,
    } as T
  }

  const completeMatch = /^\/api\/barber\/appointments\/(\d+)\/complete$/.exec(pathname)
  if (completeMatch && method === 'POST') {
    const user = parseDemoToken(token ?? '')
    if (!user || user.role !== 'BARBER') throw new Error('Não autorizado')
    const id = Number(completeMatch[1])
    const all = getAppointments()
    const index = all.findIndex((item) => item.id === id)
    if (index < 0) throw new Error('Agendamento não encontrado')
    if (all[index].barberId !== user.userId) throw new Error('Agendamento de outro barbeiro')
    if (all[index].status === 'CANCELLED') {
      throw new Error('Agendamento cancelado não pode ser atendido')
    }
    all[index] = { ...all[index], status: 'COMPLETED' }
    writeJson(DEMO_APPOINTMENTS_KEY, all)
    return all[index] as T
  }

  const reopenMatch = /^\/api\/barber\/appointments\/(\d+)\/reopen$/.exec(pathname)
  if (reopenMatch && method === 'POST') {
    const user = parseDemoToken(token ?? '')
    if (!user || user.role !== 'BARBER') throw new Error('Não autorizado')
    const id = Number(reopenMatch[1])
    const all = getAppointments()
    const index = all.findIndex((item) => item.id === id)
    if (index < 0) throw new Error('Agendamento não encontrado')
    if (all[index].barberId !== user.userId) throw new Error('Agendamento de outro barbeiro')
    if (all[index].status !== 'COMPLETED') {
      throw new Error('Só é possível reabrir atendimentos concluídos')
    }
    all[index] = { ...all[index], status: 'SCHEDULED' }
    writeJson(DEMO_APPOINTMENTS_KEY, all)
    return all[index] as T
  }

  if (pathname === '/api/barber/schedule' && method === 'GET') {
    const user = parseDemoToken(token ?? '')
    if (!user || user.role !== 'BARBER') throw new Error('Não autorizado')
    return { days: scheduleFor(user.userId) } as T
  }

  if (pathname === '/api/barber/schedule' && method === 'PUT') {
    const user = parseDemoToken(token ?? '')
    if (!user || user.role !== 'BARBER') throw new Error('Não autorizado')
    const days = (body.days as WeeklyHour[]) ?? DEFAULT_SCHEDULE
    const all = getSchedules()
    all[String(user.userId)] = days
    writeJson(DEMO_SCHEDULE_KEY, all)
    return { days } as T
  }

  if (pathname === '/api/barber/blocks' && method === 'GET') {
    const user = parseDemoToken(token ?? '')
    if (!user || user.role !== 'BARBER') throw new Error('Não autorizado')
    const from = url.searchParams.get('from') ?? ''
    const to = url.searchParams.get('to') ?? ''
    const blocks = getBlocks()
      .filter((item) => {
        if (item.barberId !== user.userId) return false
        const day = item.startsAt.slice(0, 10)
        return day >= from && day <= to
      })
      .map(({ barberId: _barberId, ...block }) => block)
    return { blocks } as T
  }

  if (pathname === '/api/barber/blocks' && method === 'POST') {
    const user = parseDemoToken(token ?? '')
    if (!user || user.role !== 'BARBER') throw new Error('Não autorizado')
    const block: DemoBlockedPeriod = {
      id: nextId(getBlocks()),
      barberId: user.userId,
      startsAt: String(body.startsAt),
      endsAt: String(body.endsAt),
      reason: body.reason ? String(body.reason) : null,
    }
    const all = [...getBlocks(), block]
    writeJson(DEMO_BLOCKS_KEY, all)
    const { barberId: _barberId, ...publicBlock } = block
    return publicBlock as T
  }

  const deleteBlockMatch = /^\/api\/barber\/blocks\/(\d+)$/.exec(pathname)
  if (deleteBlockMatch && method === 'DELETE') {
    const user = parseDemoToken(token ?? '')
    if (!user || user.role !== 'BARBER') throw new Error('Não autorizado')
    const id = Number(deleteBlockMatch[1])
    writeJson(
      DEMO_BLOCKS_KEY,
      getBlocks().filter((item) => !(item.id === id && item.barberId === user.userId)),
    )
    return undefined as T
  }

  throw new Error(`Rota demo não implementada: ${method} ${pathname}`)
}
