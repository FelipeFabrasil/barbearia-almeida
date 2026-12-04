import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import { BrandHero } from '../components/BrandHero'
import { IconLock, IconPhone } from '../components/Icons'
import { sanitizePhoneDigits } from '../loginIdentity'

export function Login() {
  const navigate = useNavigate()
  const { auth, setAuth } = useAuth()
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  if (auth?.role === 'CLIENT') return <Navigate to="/agendar" replace />
  if (auth?.role === 'BARBER') return <Navigate to="/barbeiro/agenda" replace />

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const auth = await api.login({ login: phone, password })
      setAuth(auth)
      navigate(auth.role === 'BARBER' ? '/barbeiro/agenda' : '/agendar')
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
        <p className="auth-role">Área do cliente</p>
        <h1 className="auth-title underlined">Entre com seu telefone</h1>
        <form className="auth-form" onSubmit={onSubmit}>
          <label className="field-with-icon">
            <IconPhone />
            <input
              value={phone}
              onChange={(e) => setPhone(sanitizePhoneDigits(e.target.value))}
              required
              minLength={8}
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="tel"
              placeholder="Telefone"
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
            {loading ? 'Entrando…' : 'Login'}
          </button>
        </form>
        <p className="auth-footer">
          Não possui uma conta? <Link to="/cadastro">Faça o seu cadastro</Link>
        </p>
        <p className="auth-footer">
          É barbeiro? <Link to="/barbeiro/login">Entrar com número de login</Link>
        </p>
        <p className="muted demo-hint">
          Demo — cliente: 11999990000 / cliente123
        </p>
      </div>
    </section>
  )
}
