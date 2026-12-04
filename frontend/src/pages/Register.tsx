import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import { BrandHero } from '../components/BrandHero'
import { IconLock, IconPhone, IconUser } from '../components/Icons'
import { sanitizePhoneDigits } from '../loginIdentity'

export function Register() {
  const navigate = useNavigate()
  const { setAuth } = useAuth()
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const auth = await api.register({ fullName, phone, password })
      setAuth(auth)
      navigate('/agendar')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível cadastrar')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="auth-screen">
      <BrandHero />
      <div className="auth-body">
        <h1 className="auth-title underlined">Crie sua conta</h1>
        <p className="auth-lead">Cadastro de cliente com telefone, nome completo e senha.</p>
        <form className="auth-form" onSubmit={onSubmit}>
          <label className="field-with-icon">
            <IconUser />
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              minLength={3}
              autoComplete="name"
              placeholder="Nome completo"
            />
          </label>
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
              minLength={6}
              autoComplete="new-password"
              placeholder="Senha (mín. 6)"
            />
          </label>
          {error ? <p className="error">{error}</p> : null}
          <button className="btn btn-primary full" type="submit" disabled={loading}>
            {loading ? 'Cadastrando…' : 'Cadastrar'}
          </button>
        </form>
        <p className="auth-footer">
          Já tem conta? <Link to="/login">Entrar com telefone</Link>
        </p>
        <p className="auth-footer">
          É barbeiro? <Link to="/barbeiro/login">Entrar com número de login</Link>
        </p>
      </div>
    </section>
  )
}
