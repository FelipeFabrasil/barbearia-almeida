import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'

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
    <section className="stack">
      <div>
        <h1 className="section-title">Entrar</h1>
        <p className="section-lead">Acesse com telefone e senha para continuar o agendamento.</p>
      </div>
      <form className="panel form-grid" onSubmit={onSubmit}>
        <label>
          Telefone
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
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
            placeholder="Sua senha"
          />
        </label>
        {error ? <p className="error">{error}</p> : null}
        <button className="btn btn-primary" type="submit" disabled={loading}>
          {loading ? 'Entrando…' : 'Entrar'}
        </button>
        <p className="muted">
          Novo por aqui? <Link to="/cadastro">Criar conta</Link>
        </p>
      </form>
    </section>
  )
}
