/** Detecta se o identificador de login é e-mail (barbeiro) ou telefone (cliente). */
export function looksLikeEmail(value: string): boolean {
  return value.trim().includes('@')
}

/** Letras ou @ indicam caminho de e-mail no campo unificado. */
export function looksLikeEmailInput(value: string): boolean {
  return /[a-zA-Z@]/.test(value)
}

/** Campo unificado: só dígitos no telefone; libera letras/@ para e-mail. */
export function sanitizeLoginIdentity(value: string): string {
  if (looksLikeEmailInput(value)) return value
  return value.replace(/\D/g, '')
}

/** Telefone de cadastro: somente dígitos. */
export function sanitizePhoneDigits(value: string): string {
  return value.replace(/\D/g, '')
}

export type LoginRoleHint = 'email' | 'phone' | 'unknown'

export function loginRoleHint(value: string): LoginRoleHint {
  const trimmed = value.trim()
  if (!trimmed) return 'unknown'
  if (looksLikeEmail(trimmed) || looksLikeEmailInput(trimmed)) return 'email'
  return 'phone'
}
