# FeedbackHub

An internal product feedback board. Employees submit requests, vote and comment; admins triage and moderate.

> **Status:** starter applications and local infrastructure only. No product features are implemented yet.

## Structure

| Path | Contents |
|---|---|
| `frontend/` | Angular 21 application |
| `backend/` | NestJS 11 API |
| `infra/` | PostgreSQL and Keycloak configuration |
| `compose.yaml` | Local infrastructure |
| [`DECISIONS.md`](DECISIONS.md) | Technology and architecture decisions |
| [`plan.md`](plan.md) | Implementation plan and progress |
| [`SCOPE.md`](SCOPE.md) | Scope and assumptions (to be written) |
| [`AI_COLLABORATION.md`](AI_COLLABORATION.md) | How AI is used in this project |

## Requirements

- Node.js 22.12 or later in the 22.x line, or 24+
- npm 10+
- Docker with Compose v2

## Run locally

### 1. Infrastructure

Create your local settings once, then start everything with one command:

```bash
cp .env.example .env
docker compose up -d --wait
```

| Service | Address | Sign-in |
|---|---|---|
| Keycloak admin console | http://localhost:8080 | `KEYCLOAK_ADMIN_*` in `.env` |
| Mailpit (test inbox) | http://localhost:8025 | None |
| PostgreSQL | `localhost:5432` | `APP_DB_*` in `.env` |

Two demo accounts are created: `user@feedbackhub.test` and `admin@feedbackhub.test`. Their passwords are `DEMO_USER_PASSWORD` and `DEMO_ADMIN_PASSWORD` in `.env`.

`docker compose down` stops the services and keeps the data.

Database accounts and the Keycloak realm are created on the first start only. To apply later changes to `.env` or the realm file, reset everything. **This deletes all local data:**

```bash
docker compose down -v
docker compose up -d --wait
```

**GitHub sign-in (optional).** Create a GitHub OAuth app with the callback URL `http://localhost:8080/realms/feedbackhub/broker/github/endpoint`. Put its ID and secret in `.env`, set `GITHUB_LOGIN_ENABLED=true`, then reset as above.

### 2. Applications

Backend, at http://localhost:3000:

```bash
cd backend
npm ci
npm run start:dev
```

Frontend, in a second terminal, at http://localhost:4200:

```bash
cd frontend
npm ci
npm start
```

## Tests

```bash
cd backend
npm test
npm run test:e2e
```

```bash
cd frontend
npm test -- --watch=false
```

## What works

- Both starter applications build, run and pass their generated tests.
- PostgreSQL, Keycloak and Mailpit start with one command.
- Keycloak supports email/password sign-in, registration with email confirmation, and optional GitHub sign-in.

## What does not work yet

- Product features, database schema and deployment.
- The applications are not connected to Keycloak, the database or each other.
- GitHub sign-in is configured but has not been tested with a real GitHub OAuth app.

## AI attribution

A commit is **AI-heavy** when AI wrote most of its content. These commits end with this trailer:

```text
Co-Authored-By: Claude <model> <noreply@anthropic.com>
```

Commits without the trailer were written mostly by hand. List the AI-heavy ones with:

```bash
git log --grep="Co-Authored-By: Claude"
```
