# FeedbackHub

An internal product feedback board. Employees submit requests, vote and comment; admins triage and moderate.

> **Status:** the API and the web app cover all user and admin features. The whole system runs on a local Kubernetes cluster.

## Structure

| Path | Contents |
|---|---|
| `frontend/` | Angular 21 application |
| `backend/` | NestJS 11 API |
| `infra/` | PostgreSQL and Keycloak configuration |
| `deploy/` | Kubernetes manifests: `base` for every environment, `local` for one computer |
| `compose.yaml` | Local infrastructure, and optionally the whole app |
| [`DECISIONS.md`](DECISIONS.md) | Technology and architecture decisions |
| [`plan.md`](plan.md) | Implementation plan and progress |
| [`SCOPE.md`](SCOPE.md) | Scope, assumptions and what was left out |
| [`AI_COLLABORATION.md`](AI_COLLABORATION.md) | How AI is used in this project |

## Requirements

- Node.js 22.12 or later in the 22.x line, or 24+
- npm 10+
- Docker with Compose v2

## Run locally

```bash
git clone https://github.com/Majd-Saati/feedbackhub.git
cd feedbackhub
```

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

To see the sign-in design in an older installation without a reset, run `docker compose up -d`. Then open the `feedbackhub` realm in the Keycloak admin console. Under **Realm settings**, choose the login theme `feedbackhub` in **Themes**, and turn on internationalization with English and Arabic in **Localization**.

**Google sign-in (optional).** The Google button stays hidden until you add your own keys:

1. In [Google Cloud Console](https://console.cloud.google.com), open **Google Auth Platform** and create an **External** app.
2. Under **Audience**, add your Google account as a test user.
3. Under **Clients**, create a **Web application** with this redirect URI: `http://localhost:8080/realms/feedbackhub/broker/google/endpoint`
4. In `.env`, set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `GOOGLE_LOGIN_ENABLED=true`.
5. Reset as above.

### 2. Applications

Choose one way.

**In Docker**, without installing anything else. This starts the web app at http://localhost:4200 and the API at http://localhost:3000, creates the tables and adds sample data:

```bash
docker compose --profile app up -d --build --wait
```

It uses production mode, so the interactive API documentation is off, and the API accepts only web browsers. Stop everything with `docker compose --profile app down`. The first build downloads a few hundred megabytes.

**With Node.js**, for development. If the app is running in Docker, first stop it with `docker compose stop web api`, because it uses the same ports. Backend, at http://localhost:3000:

```bash
cd backend
npm ci
npm run db:migrate
npm run db:seed
npm run start:dev
```

| Address | Purpose |
|---|---|
| http://localhost:3000/api/docs | Interactive API documentation (not available in production) |
| http://localhost:3000/api/openapi.json | OpenAPI file |
| http://localhost:3000/health/live | Is the process running? |
| http://localhost:3000/health/ready | Can it reach the database? |

`db:migrate` creates the tables. `db:seed` adds categories, statuses and sample content, and is safe to run again.

Frontend, in a second terminal, at http://localhost:4200:

```bash
cd frontend
npm ci
npm start
```

Sign in with one of the demo accounts above. Use port 4200, because Keycloak and the API accept no other address for the web app.

If the browser reports a CORS error during sign-in, try a private window. Extensions that change CORS headers cause this.

## Run on Kubernetes

This runs the whole system in a local cluster, with its own database. You need `kubectl` and one of these:

- **Docker Desktop** (tested): turn on Kubernetes in its settings and choose **kind**. It finds locally built images by itself.
- **[kind](https://kind.sigs.k8s.io)**: `kind create cluster`

Docker needs about 4 GB of memory. On a small computer, stop Docker Compose first with `docker compose stop`, and build the images before you deploy.

```bash
# 1. Build the three images. Compose needs the .env file from "Run locally".
docker compose --profile app build

# Only for kind:
kind load docker-image feedbackhub-web:latest feedbackhub-api:latest feedbackhub-migrate:latest

# 2. Create the secrets. The examples contain public demo values, and Git ignores the copies.
cp deploy/local/secrets.env.example deploy/local/secrets.env
cp deploy/local/api-secrets.env.example deploy/local/api-secrets.env

# 3. Deploy, and wait until everything is ready. The first time, images are downloaded.
kubectl apply -k deploy/local
kubectl -n feedbackhub wait --for=condition=Available deployment --all --timeout=15m

# 4. Open one port to the cluster. Keep this running.
kubectl -n feedbackhub port-forward service/traefik 8090:8090
```

| Address | Purpose |
|---|---|
| http://feedbackhub.localhost:8090 | The app. Sign in with the demo accounts above |
| http://auth.feedbackhub.localhost:8090 | Keycloak |
| http://mail.feedbackhub.localhost:8090 | Received emails |

Chrome, Edge and Firefox open `.localhost` addresses without any setup. Other browsers may need them in the hosts file.

To release a change, build the images with a new tag, because the cluster can keep using an older `latest`. Set the tag under `images` in `deploy/local/kustomization.yaml`, and apply again. If the last release was less than ten minutes ago, first run `kubectl -n feedbackhub delete job database-update`.

To remove everything, **including the data in the cluster**:

```bash
kubectl delete -k deploy/local
```

[DECISIONS.md](DECISIONS.md#16-deployment-kubernetes) explains how the manifests are organized.

## Tests

```bash
cd backend
npm test
npm run test:e2e
```

`test:e2e` needs the infrastructure running. It uses a separate database, created automatically next to the local one, and signs its own test tokens.

```bash
cd frontend
npm test -- --watch=false
```

## What works

- Both applications build, run and pass their tests.
- The web app signs in and out through Keycloak, renews the session while it is used, and offers to sign in again when it ends.
- The web app loads its startup data with one request, and offers a retry when that fails.
- The web app works on phones and desktops, in light, dark and system themes. The chosen theme is saved in the account.
- The web app is in English and Arabic, with a right-to-left layout. The language is chosen in the header or the profile, and saved in the browser and the account.
- Users can choose a main and a secondary color in their profile, saved in the account.
- In the web app, users can search, filter, sort and page through requests, and share the result as a link.
- **My requests** shows only the requests of the signed-in user, with the same search, filters and sorting.
- They can submit, edit and delete their own requests, vote, and comment. The app asks before unsaved text is lost and before anything is deleted.
- They can change their name, avatar and preferences, and delete their account.
- The admin area is hidden from other users, and its code is not downloaded for them.
- The API validates its settings and all input, and returns every error in one shape.
- Every API route requires a valid Keycloak token unless marked public, and admin routes require the admin role.
- The first sign-in creates a local profile, following the registration policy.
- One startup request, `GET /api/bootstrap`, returns the user, preferences, public settings, categories and statuses.
- Admins can add, edit, reorder, retire, restore and delete categories and statuses, and choose the default status.
- Admins can change the status of a request, and pin or unpin it.
- Admins can review pending comments, approve or delete them, and delete any request.
- Admins can change the application settings, and invite people by email address.
- Everyone signed in can search, filter, sort and page through requests, and open one. `GET /api/users/me/requests` does the same for their own requests, and takes the user from the token.
- Users can submit requests up to the limit set by an admin, and edit or delete their own.
- Users can vote once for each request and withdraw the vote, unless an admin switches voting off.
- Users can comment up to 10 times per minute, and edit or delete their own comments. With approval on, others see a comment only after an admin approves it.
- Users can change their name, avatar and preferences, and delete their account.
- The author of a request gets emails about new comments, votes and status changes. A deleted account gets a last email. Each kind can be switched off, and is sent in the user's language.
- The API can refuse simple bots and scripts by checking a header that browsers add. `BROWSERS_ONLY` in `.env` switches this for development with Node.js; in Docker and on Kubernetes it is on. [DECISIONS.md](DECISIONS.md#18-request-limits-and-scripts) explains its limits.
- Every API route is listed in a permission test, which fails when a new route is added without deciding who may use it.
- PostgreSQL, Keycloak and Mailpit start with one command, and the app can start with them.
- The database schema and sample data are in place, with tests for the main data rules.
- Keycloak supports email/password sign-in, registration with email confirmation, and optional Google sign-in (tested with a real Google account).
- On Kubernetes, the app keeps answering while it restarts or loses one copy.

## What does not work yet

- The Kubernetes setup is for one computer. There is no production overlay, certificate or automatic release yet.
- Invitations are not sent by email. The admin has to tell the person.

[SCOPE.md](SCOPE.md) lists the assumptions, and what was simplified or left out.

## AI attribution

A commit is **AI-heavy** when AI wrote most of its content. These commits end with this trailer:

```text
Co-Authored-By: Claude <model> <noreply@anthropic.com>
```

Commits without the trailer were written mostly by hand. List the AI-heavy ones with:

```bash
git log --grep="Co-Authored-By: Claude"
```
