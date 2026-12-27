# RAFTER Backend (`@rafter/backend`)

Modular monolith backend API built with **Node.js + Express + TypeScript + Prisma + Supabase Auth + Amazon S3 + Amazon SES**, implementing **Phases 0–18** of the RAFTER Backend Development Handbook.

## Quick Start

1. Copy `.env.example` to `.env` and fill in your Supabase URL, JWKS URL, and PostgreSQL `DATABASE_URL` (IPv4 Session Pooler URI recommended).
2. Install dependencies & generate Prisma Client:
   ```bash
   npm install
   npm run prisma:generate
   ```
3. Run quality checks & tests:
   ```bash
   npm run typecheck
   npm run lint
   npm test
   npm run build
   ```
4. Start development or production server:
   ```bash
   npm run dev
   # or
   npm start
   ```
5. Local Docker build & run:
   ```bash
   docker build -t rafter-backend:local .
   docker run --rm -p 4000:4000 --env-file .env rafter-backend:local
   ```
6. Clean up abandoned `PENDING` S3 uploads (cron/scheduled task):
   ```bash
   npm run uploads:cleanup
   ```

## Documentation
- [docs/api.md](./docs/api.md) — API v1 reference
- [docs/openapi.yaml](./docs/openapi.yaml) — OpenAPI 3.1 specification
- [docs/architecture.md](./docs/architecture.md) — Modular monolith & security design
- [docs/data-model.md](./docs/data-model.md) — Entities, constraints, retention & backup/restore guide
- [docs/deployment.md](./docs/deployment.md) — AWS ECS deployment guide
- [docs/runbooks.md](./docs/runbooks.md) — Operational runbooks (9 scenarios)
- [docs/launch-checklist.md](./docs/launch-checklist.md) — Production launch checklist
- [docs/scaling-roadmap.md](./docs/scaling-roadmap.md) — 0 → 10,000+ user scaling plan
- [SECURITY.md](./SECURITY.md) — Vulnerability reporting & baseline controls
