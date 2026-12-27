# RAFTER Production Launch Checklist (Phase 17)

## Infrastructure
- [ ] AWS root MFA enabled; no root access keys created.
- [ ] AWS Budgets alerts configured ($5, $10, $20 actual & forecast).
- [ ] Production endpoint uses HTTPS with valid TLS certificate.
- [ ] Security groups restrict SSH to admin IP and block direct public access to port `4000`.
- [ ] Least-privilege IAM roles attached (`rafter-ecs-task-execution-role`, `rafter-ecs-task-role`, GitHub OIDC role).
- [ ] CloudWatch log group `/ecs/rafter-api` retention set to 7–14 days.
- [ ] Secrets stored in SSM Parameter Store (no `.env` baked into Docker image).
- [ ] Unused NAT Gateways / idle ALBs / extra instances avoided or cleaned up.

## Application
- [x] Supabase JWT verification implemented (`jose` JWKS / secret fallback).
- [x] Authorization, ownership, block, and role checks tested (`vitest`).
- [x] Input validation (Zod `.strict()`, HTML-tag rejection, URL validation) enforced.
- [x] Consistent JSON error envelopes with `X-Request-Id` correlation IDs.
- [x] Per-route-class rate limiting enabled.
- [x] Versioned Prisma migrations applied (`202612250001_init`, `202612260002_phases_6_to_10`, `202612270003_events_and_courses`).
- [x] Cursor pagination (`default 20`, `max 50`) implemented on collection endpoints.
- [x] S3 presigned upload rules (MIME, extension, size, random owner-scoped key, `headObject` verify).
- [x] CORS restricted to explicit `FRONTEND_ORIGIN` allowlist (wildcards rejected).
- [x] `/health` and bounded `/ready` checks implemented and verified live.
- [x] Graceful `SIGTERM` / `SIGINT` shutdown implemented.
- [x] Dockerfile multi-stage build, non-root `USER node`, `HEALTHCHECK` configured.

## Product & Operations
- [x] Abuse/reporting, blocking, audit logging, and account deactivation APIs implemented.
- [x] Operational runbooks documented in `backend/docs/runbooks.md`.
- [ ] Verify Supabase backup/restore procedure on a test project.
- [ ] Complete GitHub Actions OIDC setup and run first ECR/ECS deploy.
- [ ] Verify frontend (`Vercel`) calls production HTTPS API end-to-end.
- [ ] Review privacy policy, terms, and Indian DPDP obligations before public launch.
