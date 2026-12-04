/** Códigos de barbeiro: 4–6 dígitos. Telefone de cliente: 8+ dígitos. */
export const BARBER_LOGIN_MAX_DIGITS = 6
export const CLIENT_PHONE_MIN_DIGITS = 8

/** Somente dígitos (login unificado, telefone ou número do barbeiro). */
export function sanitizeDigits(value: string): string {
  return value.replace(/\D/g, '')
}

/** Alias para cadastro de cliente. */
export function sanitizePhoneDigits(value: string): string {
  return sanitizeDigits(value)
}

export type LoginRoleHint = 'barber' | 'phone' | 'unknown'

/** Discrimina código curto (barbeiro) vs telefone (cliente). */
export function loginRoleHint(value: string): LoginRoleHint {
  const digits = sanitizeDigits(value)
  if (!digits) return 'unknown'
  if (digits.length <= BARBER_LOGIN_MAX_DIGITS) return 'barber'
  if (digits.length >= CLIENT_PHONE_MIN_DIGITS) return 'phone'
  return 'unknown'
}

export function looksLikeBarberLogin(value: string): boolean {
  return loginRoleHint(value) === 'barber'
}
