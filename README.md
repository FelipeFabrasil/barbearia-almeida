# Barbearia Almeida — sistema de agendamento (MVP)

Monorepo do agendamento web da **Barbearia Almeida**: o cliente marca horário sozinho; o barbeiro acompanha a agenda.

## Stack

- `frontend/` — React + Vite + TypeScript
- `backend/` — Spring Boot 3.4 (Java 21) + JWT + JPA
- `docker-compose.yml` — PostgreSQL 16

## Pré-requisitos

- Node.js 20+
- Java 21
- Maven 3.9+ (ou use `./mvnw` em `backend/`)
- Docker + Docker Compose (para o Postgres)

## Subir o banco

Na raiz do repositório:

```bash
docker compose up -d
```

Credenciais padrão (já usadas pelo backend):

| Variável | Valor |
|----------|-------|
| DB | `barbearia_almeida` |
| User | `barbearia` |
| Password | `barbearia` |
| Port | `5432` |

## Backend

```bash
cd backend
./mvnw spring-boot:run
```

API em `http://localhost:8080`.

### Seed (MVP)

Barbeiros:

| Nome | Telefone | Senha |
|------|----------|-------|
| Almeida | `11999990001` | `barbeiro123` |
| Ricardo | `11999990002` | `barbeiro123` |

Serviços: Corte (30 min), Barba (30 min), Corte + Barba (60 min).  
Funcionamento: seg–sáb 09:00–19:00, slots de 30 min.

### Endpoints principais

- `POST /api/auth/register` — cadastro cliente (telefone, nome completo, senha)
- `POST /api/auth/login` — login cliente
- `POST /api/auth/barber/login` — login barbeiro
- `GET /api/barbers` — lista barbeiros
- `GET /api/services` — lista serviços
- `GET /api/barbers/{id}/slots?serviceId=&date=YYYY-MM-DD` — slots livres
- `POST /api/appointments` — criar (JWT cliente)
- `GET /api/appointments/mine` — meus agendamentos
- `POST /api/appointments/{id}/cancel` — cancelar
- `GET /api/barber/agenda?from=&to=` — agenda do barbeiro (JWT barbeiro)

## Frontend

```bash
cd frontend
npm install
npm run dev
```

App em `http://localhost:5173` (proxy `/api` → `http://localhost:8080`).

Fluxo: landing pública (link compartilhável) → cadastro/login → escolher barbeiro → serviço/data → horário → confirmação.  
Área do barbeiro: `/barbeiro/login` → `/barbeiro/agenda`.

## Observações

- Integração WhatsApp Business API fica fora deste MVP; a landing serve como link público para compartilhar.
- Em produção, troque `JWT_SECRET` e as credenciais do banco.
