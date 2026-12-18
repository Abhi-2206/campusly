# Campusly

A modular, Progressive Web App (PWA) campus super app built for students, teachers, and administrators.

## Tech Stack

- **Frontend:** React (Vite + TypeScript), Tailwind CSS, React Router, Axios, TanStack React Query, PWA
- **Backend:** Node.js, Express (TypeScript), Prisma ORM, PostgreSQL, Redis, Socket.IO, Zod, Swagger (`/api/docs`)
- **Tooling:** npm workspaces, Docker Compose, ESLint, Prettier, GitHub Actions CI

## Quick Start (Local)

### Prerequisites

- Node.js `>= 22` and npm `>= 10`
- PostgreSQL `16+` and Redis `7+` (or run them via Docker)

### 1. Configure environment variables

```bash
cp .env.example .env
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Update secrets in `.env` / `server/.env` as needed. Never commit `.env` files.

### 2. Install dependencies & run

```bash
npm install
npm run dev
```

- **Client:** http://localhost:5173
- **Server:** http://localhost:4000 (health check: `GET /health`)

## Quick Start (Docker Compose)

```bash
cp .env.example .env
docker compose up --build
```

This starts PostgreSQL (`5432`), Redis (`6379`), the Express API (`4000`), and the Vite client (`5173`).

## Root Scripts

| Command                | Description                                   |
| ---------------------- | --------------------------------------------- |
| `npm run dev`          | Run both `/server` and `/client` concurrently |
| `npm run build`        | Typecheck and build all workspaces            |
| `npm run typecheck`    | Run TypeScript typechecking across workspaces |
| `npm run lint`         | Run ESLint across the monorepo                |
| `npm run format`       | Format code with Prettier                     |
| `npm run format:check` | Check Prettier formatting                     |

## Project Structure

```text
campusly/
├── client/                 # React + Vite PWA frontend
├── server/                 # Express + Prisma modular API
├── .github/workflows/      # CI pipeline
├── docker-compose.yml      # Postgres, Redis, server, client
├── CONTRIBUTING.md         # Git flow, PR rules, module ownership
└── MODULE_TEMPLATE.md      # Step-by-step guide to add a new module
```
