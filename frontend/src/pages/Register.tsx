import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'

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
    <section className="stack">
      <div>
        <h1 className="section-title">Criar conta</h1>
        <p className="section-lead">
          Cadastre-se com telefone, nome completo e senha para agendar.
        </p>
      </div>
      <form className="panel form-grid" onSubmit={onSubmit}>
        <label>
          Nome completo
          <input
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
            minLength={3}
            placeholder="Seu nome"
          />
        </label>
        <label>
          Telefone
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
            minLength={8}
            inputMode="tel"
            placeholder="11999990000"
          />
        </label>
        <label>
          Senha
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            placeholder="Mínimo 6 caracteres"
          />
        </label>
        {error ? <p className="error">{error}</p> : null}
        <button className="btn btn-primary" type="submit" disabled={loading}>
          {loading ? 'Cadastrando…' : 'Cadastrar e agendar'}
        </button>
        <p className="muted">
          Já tem conta? <Link to="/login">Entrar</Link>
        </p>
      </form>
    </section>
  )
}
