/** Detecta se o identificador de login é e-mail (barbeiro) ou telefone (cliente). */
export function looksLikeEmail(value: string): boolean {
  return value.trim().includes('@')
}

export type LoginRoleHint = 'email' | 'phone' | 'unknown'

export function loginRoleHint(value: string): LoginRoleHint {
  const trimmed = value.trim()
  if (!trimmed) return 'unknown'
  if (looksLikeEmail(trimmed)) return 'email'
  return 'phone'
}
