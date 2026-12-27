# RAFTER Backend — Architecture & Design Decisions (Phases 0–18)

## 1. Phase 0: Scope & Explicit Database Decision
- **Runtime:** Node.js + Express + TypeScript (modular monolith).
- **Database Access:** PostgreSQL (Supabase) accessed exclusively from the server via **Prisma ORM** (`DATABASE_URL`). No database credentials or `SUPABASE_SERVICE_ROLE_KEY` are exposed to browser clients.
- **Authentication:** Supabase Auth issues JWTs; the backend verifies Bearer tokens cryptographically via Supabase JWKS (`SUPABASE_JWKS_URL`) or configured JWT secret, extracting the trusted `sub` claim.
- **Cost & Early-Stage Guardrails:** Single backend service, bounded readiness checks, no Redis/NAT Gateway/ALB required for 0–100 users, in-memory rate limiting (`read`, `write`, `strict`, and per-conversation messaging limits) as baseline for single-task deployment.

## 2. Layered Module Flow
```text
Route -> Middleware (Auth, RateLimit, Zod Validation) -> Controller -> Service (Business Rules & AuthZ) -> Repository (Prisma / SQL) -> PostgreSQL
```

## 3. Security & Upload Ownership
- Row Level Security policies are defined in `database/policies/row-level-security/001_rls_policies.sql` as defense-in-depth if Supabase browser queries are ever used.
- Every endpoint enforces ownership, visibility (`PUBLIC` / `CONNECTIONS` / `PRIVATE`), company membership, roles (`USER` / `MODERATOR` / `ADMIN`), and bidirectional block rules explicitly in the service & policy layers (`src/core/policies/authorization.ts`).
- All S3 media keys attached to profiles (`avatarKey`, `coverKey`), posts (`media[].s3Key`), companies (`logoKey`), job applications (`resumeKey`), and messages (`attachments[].s3Key`) are strictly prefix-validated against `uploads/<purpose>/<userId>/`.
- Abandoned `PENDING` uploads are cleaned up via `npm run uploads:cleanup` (`scripts/cleanup-abandoned-uploads.ts`).
