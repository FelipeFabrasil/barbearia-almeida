import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import { BrandHero } from '../components/BrandHero'
import { IconLock, IconMail, IconPhone } from '../components/Icons'
import { loginRoleHint, looksLikeEmailInput, sanitizeLoginIdentity } from '../loginIdentity'

export function Login() {
  const navigate = useNavigate()
  const { setAuth } = useAuth()
  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const hint = loginRoleHint(login)

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const auth = await api.login({ login, password })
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
        <h1 className="auth-title underlined">Entrar</h1>
        <p className="auth-lead">
          Use o telefone se for cliente, ou o e-mail se for barbeiro.
        </p>
        <form className="auth-form" onSubmit={onSubmit}>
          <label className="field-with-icon">
            {hint === 'email' ? <IconMail /> : <IconPhone />}
            <input
              value={login}
              onChange={(e) => setLogin(sanitizeLoginIdentity(e.target.value))}
              required
              inputMode={looksLikeEmailInput(login) ? 'email' : 'numeric'}
              autoComplete="username"
              placeholder="Telefone ou e-mail"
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
            {loading ? 'Entrando…' : 'Entrar'}
          </button>
        </form>
        <p className="auth-footer">
          Não possui uma conta? <Link to="/cadastro">Faça o seu cadastro</Link>
        </p>
        <p className="muted demo-hint">
          Demo — cliente: 11999990000 / cliente123 · barbeiro: almeida@barbeariaalmeida.com /
          barbeiro123
        </p>
      </div>
    </section>
  )
}
