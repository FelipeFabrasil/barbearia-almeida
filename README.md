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

Barbeiros (login por **número de login** + senha; códigos de 4 dígitos, distintos do telefone do cliente):

| Nome | Número de login | Senha |
|------|-----------------|-------|
| Wesley | `1001` | `barbeiro123` |
| Bruno | `1002` | `barbeiro123` |

Clientes usam telefone + senha no cadastro/login (não há seed de cliente).

Serviços: Corte (30 min), Barba (30 min), Corte + Barba (60 min).  
Expediente padrão (editável por barbeiro): seg–sáb 08:00–18:00 com almoço 12:00–13:00; domingo fechado. Slots de 30 min.

> Se o Postgres ainda tinha barbeiros com e-mail, recrie o volume (`docker compose down -v && docker compose up -d`) para o seed com número de login.

### Endpoints principais

- `POST /api/auth/register` — cadastro cliente (telefone, nome completo, senha)
- `POST /api/auth/login` — login numérico: telefone (≥8 dígitos) → cliente; código curto (≤6) → barbeiro
- `POST /api/auth/barber/login` — login barbeiro (`loginNumber` + senha)
- `GET /api/barbers` — lista barbeiros
- `GET /api/barbers/{id}` — barbeiro ativo (para abrir a agenda dele)
- `GET /api/services` — lista serviços
- `GET /api/barbers/{id}/slots?serviceId=&date=YYYY-MM-DD` — slots livres só daquele barbeiro
- `POST /api/appointments` — criar (JWT cliente; vinculado ao `barberId`)
- `GET /api/appointments/mine` — meus agendamentos
- `POST /api/appointments/{id}/cancel` — cancelar
- `GET /api/barber/agenda?from=&to=` — agenda exclusiva do barbeiro autenticado (`barberId`, `barberName`, `appointments`)
- `GET/PUT /api/barber/schedule` — grade semanal do barbeiro (início/fim/almoço por dia)
- `GET /api/barber/blocks?from=&to=` — bloqueios no período
- `POST /api/barber/blocks` — criar bloqueio (`startsAt`, `endsAt`, `reason?`)
- `DELETE /api/barber/blocks/{id}` — remover bloqueio

## Frontend

```bash
cd frontend
npm install
npm run dev
```

App em `http://localhost:5173` (proxy `/api` → `http://localhost:8080`).

Entradas separadas (só dígitos): cliente em `/` e `/login` (telefone + senha); barbeiro em `/barbeiro/login` (número de login 4–6 dígitos). Cadastro de cliente em `/cadastro`.  
Fluxo cliente (UI estilo app dark/gold): abre direto no formulário de login → `/agendar` (logo + seletores barbeiro / serviço / data e hora + CTA Agendar) com bottom nav **Agendar | Histórico | Feed | Perfil**.  
Rotas: `/agendar`, `/agendar/:barberId`, `/historico`, `/feed`, `/perfil`.  
Área do barbeiro: `/barbeiro/login` → `/barbeiro/agenda` (só a agenda do barbeiro autenticado: Minha agenda, Meu expediente, Meus bloqueios).

## Produção (VPS / Docker)

Stack isolado para conviver com outros serviços na mesma máquina (ex. Evolution API):

```bash
cp deploy/.env.example .env   # JWT_SECRET, DB_PASSWORD, CORS_ALLOWED_ORIGINS, PUBLIC_APP_URL
docker compose -f docker-compose.prod.yml --env-file .env up -d --build
```

- Postgres em `127.0.0.1:5433`, API em `127.0.0.1:8088`, front em `127.0.0.1:3080`
- Sample nginx + HTTPS: `deploy/nginx-agenda.conf.sample` (subdomínio sugerido: `agenda.<dominio>`)
- CORS via `CORS_ALLOWED_ORIGINS`; com front e `/api` no mesmo domínio, deixe `VITE_API_URL` vazio

## Observações

- Integração WhatsApp Business API fica fora deste MVP; `/` (login) serve como link público para compartilhar.
- Em produção, troque `JWT_SECRET` e as credenciais do banco.
