import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import { BrandHero } from '../components/BrandHero'
import { IconLock, IconMail } from '../components/Icons'

export function BarberLogin() {
  const navigate = useNavigate()
  const { setAuth } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const auth = await api.barberLogin({ email, password })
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
        <h1 className="auth-title underlined">Entre com seu e-mail</h1>
        <p className="auth-lead">
          Acesso exclusivo da equipe — use o e-mail cadastrado, não o telefone do cliente.
        </p>
        <form className="auth-form" onSubmit={onSubmit}>
          <label className="field-with-icon">
            <IconMail />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="username"
              placeholder="E-mail"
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
          Seed — Almeida: almeida@barbeariaalmeida.com · Ricardo: ricardo@barbeariaalmeida.com /
          barbeiro123
        </p>
      </div>
    </section>
  )
}
