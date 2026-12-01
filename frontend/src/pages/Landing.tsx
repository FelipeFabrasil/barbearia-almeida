import { Link } from 'react-router-dom'
import { useAuth } from '../auth'

export function Landing() {
  const { auth } = useAuth()
  const bookingPath = auth?.role === 'CLIENT' ? '/agendar' : '/cadastro'

  return (
    <section className="hero">
      <h1 className="hero-brand">
        Barbearia
        <em>Almeida</em>
      </h1>
      <p>
        Corte certo, no horário certo. Escolha o barbeiro, reserve seu slot e
        confirme em poucos toques.
      </p>
      <div className="cta-row">
        <Link className="btn btn-primary" to={bookingPath}>
          Agendar horário
        </Link>
        <Link className="btn btn-ghost" to="/login">
          Já tenho conta
        </Link>
      </div>
    </section>
  )
}
