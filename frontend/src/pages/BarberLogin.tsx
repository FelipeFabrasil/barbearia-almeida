import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'

export function BarberLogin() {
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
      const auth = await api.barberLogin({ phone, password })
      setAuth(auth)
      navigate('/barbeiro/agenda')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha no login')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="stack">
      <div>
        <h1 className="section-title">Área do barbeiro</h1>
        <p className="section-lead">
          Entre para ver só a sua agenda — horários, expediente e bloqueios.
        </p>
      </div>
      <form className="panel form-grid" onSubmit={onSubmit}>
        <label>
          Telefone
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
            inputMode="tel"
            placeholder="11999990001"
          />
        </label>
        <label>
          Senha
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            placeholder="Senha do barbeiro"
          />
        </label>
        {error ? <p className="error">{error}</p> : null}
        <button className="btn btn-primary" type="submit" disabled={loading}>
          {loading ? 'Entrando…' : 'Entrar na agenda'}
        </button>
        <p className="muted">
          Demo / seed — Almeida: 11999990001 · Ricardo: 11999990002 / barbeiro123
        </p>
      </form>
    </section>
  )
}
