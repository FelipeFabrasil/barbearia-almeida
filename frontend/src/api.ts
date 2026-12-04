import { enableDemoMode, handleDemoRequest, isDemoModeEnabled } from './demoData'

const API_BASE = import.meta.env.VITE_API_URL ?? ''

export type AuthResponse = {
  token: string
  role: 'CLIENT' | 'BARBER'
  userId: number
  fullName: string
  phone: string | null
  email: string | null
}

export type Barber = { id: number; name: string }
export type ServiceOffering = {
  id: number
  code: string
  name: string
  durationMinutes: number
  price: number
}
export type Slot = { startsAt: string; endsAt: string }
export type Appointment = {
  id: number
  barberId: number
  barberName: string
  serviceId: number
  serviceName: string
  startsAt: string
  endsAt: string
  status: string
  clientName: string
  clientPhone: string
}

export type DayOfWeek =
  | 'MONDAY'
  | 'TUESDAY'
  | 'WEDNESDAY'
  | 'THURSDAY'
  | 'FRIDAY'
  | 'SATURDAY'
  | 'SUNDAY'

export type WeeklyHour = {
  dayOfWeek: DayOfWeek
  active: boolean
  workStart: string
  workEnd: string
  lunchStart: string | null
  lunchEnd: string | null
}

export type BlockedPeriod = {
  id: number
  startsAt: string
  endsAt: string
  reason: string | null
}

function looksLikeApiUnavailable(response: Response, bodyText: string) {
  if ([502, 503, 504].includes(response.status)) return true
  const contentType = response.headers.get('content-type') ?? ''
  if (!contentType.includes('application/json')) return true
  if (response.status === 404 && bodyText.trim().startsWith('<')) return true
  return false
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  if (isDemoModeEnabled()) {
    return handleDemoRequest<T>(path, options, token)
  }

  const headers = new Headers(options.headers)
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json')
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  let response: Response
  try {
    response = await fetch(`${API_BASE}${path}`, { ...options, headers })
  } catch {
    enableDemoMode()
    return handleDemoRequest<T>(path, options, token)
  }

  const raw = await response.text()
  if (!response.ok && looksLikeApiUnavailable(response, raw)) {
    enableDemoMode()
    return handleDemoRequest<T>(path, options, token)
  }

  if (!response.ok) {
    let message = 'Falha na requisição'
    try {
      const data = JSON.parse(raw) as { message?: string }
      if (data.message) message = data.message
    } catch {
      /* ignore */
    }
    throw new Error(message)
  }

  if (response.status === 204 || raw.length === 0) {
    return undefined as T
  }

  const contentType = response.headers.get('content-type') ?? ''
  if (!contentType.includes('application/json')) {
    enableDemoMode()
    return handleDemoRequest<T>(path, options, token)
  }

  return JSON.parse(raw) as T
}

export const api = {
  register: (body: { phone: string; fullName: string; password: string }) =>
    request<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  login: (body: { login: string; password: string }) =>
    request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  /** Compatibilidade; preferir {@link api.login} com e-mail. */
  barberLogin: (body: { email: string; password: string }) =>
    request<AuthResponse>('/api/auth/barber/login', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  listBarbers: () => request<Barber[]>('/api/barbers'),
  getBarber: (barberId: number) => request<Barber>(`/api/barbers/${barberId}`),
  listServices: () => request<ServiceOffering[]>('/api/services'),
  listSlots: (barberId: number, serviceId: number, date: string) =>
    request<Slot[]>(
      `/api/barbers/${barberId}/slots?serviceId=${serviceId}&date=${date}`,
    ),
  createAppointment: (
    token: string,
    body: { barberId: number; serviceId: number; startsAt: string },
  ) =>
    request<Appointment>(
      '/api/appointments',
      { method: 'POST', body: JSON.stringify(body) },
      token,
    ),
  myAppointments: (token: string) =>
    request<Appointment[]>('/api/appointments/mine', {}, token),
  cancelAppointment: (token: string, id: number) =>
    request<Appointment>(
      `/api/appointments/${id}/cancel`,
      { method: 'POST' },
      token,
    ),
  barberAgenda: (token: string, from: string, to: string) =>
    request<{ barberId: number; barberName: string; appointments: Appointment[] }>(
      `/api/barber/agenda?from=${from}&to=${to}`,
      {},
      token,
    ),
  completeAppointment: (token: string, id: number) =>
    request<Appointment>(
      `/api/barber/appointments/${id}/complete`,
      { method: 'POST' },
      token,
    ),
  reopenAppointment: (token: string, id: number) =>
    request<Appointment>(
      `/api/barber/appointments/${id}/reopen`,
      { method: 'POST' },
      token,
    ),
  getBarberSchedule: (token: string) =>
    request<{ days: WeeklyHour[] }>('/api/barber/schedule', {}, token),
  updateBarberSchedule: (token: string, days: WeeklyHour[]) =>
    request<{ days: WeeklyHour[] }>(
      '/api/barber/schedule',
      { method: 'PUT', body: JSON.stringify({ days }) },
      token,
    ),
  listBarberBlocks: (token: string, from: string, to: string) =>
    request<{ blocks: BlockedPeriod[] }>(
      `/api/barber/blocks?from=${from}&to=${to}`,
      {},
      token,
    ),
  createBarberBlock: (
    token: string,
    body: { startsAt: string; endsAt: string; reason?: string },
  ) =>
    request<BlockedPeriod>(
      '/api/barber/blocks',
      { method: 'POST', body: JSON.stringify(body) },
      token,
    ),
  deleteBarberBlock: (token: string, id: number) =>
    request<void>(`/api/barber/blocks/${id}`, { method: 'DELETE' }, token),
}
