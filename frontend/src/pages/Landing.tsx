import { Link } from 'react-router-dom'
import { useAuth } from '../auth'
import { BrandHero } from '../components/BrandHero'

export function Landing() {
  const { auth } = useAuth()
  const bookingPath =
    auth?.role === 'CLIENT' ? '/agendar' : auth?.role === 'BARBER' ? '/barbeiro/agenda' : '/cadastro'

  return (
    <section className="auth-screen">
      <BrandHero />
      <div className="auth-body">
        <h1 className="auth-title">
          Agende <em>seu horário</em>
        </h1>
        <p className="auth-lead">
          Corte certo, no horário certo. Escolha o barbeiro, o serviço e confirme em poucos toques.
        </p>
        <div className="auth-actions">
          <Link className="btn btn-cta" to={bookingPath}>
            Agendar horário
          </Link>
          {!auth ? (
            <Link className="btn btn-ghost full" to="/login">
              Cliente — entrar com telefone
            </Link>
          ) : null}
          <Link className="text-link" to="/barbeiro/login">
            Barbeiro — entrar com e-mail
          </Link>
        </div>
      </div>
    </section>
  )
}
