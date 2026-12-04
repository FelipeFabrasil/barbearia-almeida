import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import { BrandHero } from '../components/BrandHero'
import { IconLock, IconScissors } from '../components/Icons'
import { sanitizeDigits } from '../loginIdentity'

export function BarberLogin() {
  const navigate = useNavigate()
  const { setAuth } = useAuth()
  const [loginNumber, setLoginNumber] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const auth = await api.barberLogin({ loginNumber, password })
      setAuth(auth)
      navigate('/barbeiro/agenda')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha no login')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="auth-screen">
      <BrandHero />
      <div className="auth-body">
        <p className="auth-role">Área do barbeiro</p>
        <h1 className="auth-title underlined">Entre com seu número de login</h1>
        <p className="auth-lead">
          Acesso da equipe — use o número de login (4 a 6 dígitos), não o telefone do cliente.
        </p>
        <form className="auth-form" onSubmit={onSubmit}>
          <label className="field-with-icon">
            <IconScissors />
            <input
              value={loginNumber}
              onChange={(e) => setLoginNumber(sanitizeDigits(e.target.value).slice(0, 6))}
              required
              minLength={4}
              maxLength={6}
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="username"
              placeholder="Número de login"
            />
          </label>
          <label className="field-with-icon">
            <IconLock />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              placeholder="Senha"
            />
          </label>
          {error ? <p className="error">{error}</p> : null}
          <button className="btn btn-primary full" type="submit" disabled={loading}>
            {loading ? 'Entrando…' : 'Entrar na agenda'}
          </button>
        </form>
        <p className="auth-footer">
          É cliente? <Link to="/login">Entrar com telefone</Link>
        </p>
        <p className="muted demo-hint">
          Seed — Almeida: 1001 · Ricardo: 1002 / barbeiro123
        </p>
      </div>
    </section>
  )
}
