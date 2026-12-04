import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import { BrandHero } from '../components/BrandHero'
import { IconLock, IconPhone } from '../components/Icons'

export function Login() {
  const navigate = useNavigate()
  const { setAuth } = useAuth()
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const auth = await api.login({ phone, password })
      setAuth(auth)
      navigate('/agendar')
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
              onChange={(e) => setPhone(e.target.value)}
              required
              inputMode="tel"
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
          É barbeiro? <Link to="/barbeiro/login">Entrar com e-mail</Link>
        </p>
        <p className="muted demo-hint">
          Demo sem API — 11999990000 / cliente123 (qualquer cadastro também funciona).
        </p>
      </div>
    </section>
  )
}
