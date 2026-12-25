# FeedbackHub

An internal product feedback board. Employees submit requests, vote and comment; admins triage and moderate.

> **Status:** project foundation only. No product features are implemented yet.

## Structure

| Path | Contents |
|---|---|
| `frontend/` | Angular 21 application |
| `backend/` | NestJS 11 API |
| [`DECISIONS.md`](DECISIONS.md) | Technology and architecture decisions |
| [`plan.md`](plan.md) | Implementation plan and progress |
| [`SCOPE.md`](SCOPE.md) | Scope and assumptions (to be written) |
| [`AI_COLLABORATION.md`](AI_COLLABORATION.md) | How AI is used in this project |

## Requirements

- Node.js 22.12 or later in the 22.x line, or 24+
- npm 10+

## Run locally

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

## What does not work yet

- Product features, database, authentication, containers and deployment.
- The frontend is not connected to the backend.

## AI attribution

A commit is **AI-heavy** when AI wrote most of its content. These commits end with this trailer:

```text
Co-Authored-By: Claude <model> <noreply@anthropic.com>
```

Commits without the trailer were written mostly by hand. List the AI-heavy ones with:

```bash
git log --grep="Co-Authored-By: Claude"
```
