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
        Corte certo, no horário certo. Cada barbeiro tem a própria agenda — escolha
        a dele, reserve o slot e confirme.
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
