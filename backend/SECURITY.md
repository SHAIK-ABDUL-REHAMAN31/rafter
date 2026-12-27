# Security Policy — RAFTER Backend

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for security vulnerabilities.

Instead, report suspected security issues privately to the RAFTER security team:
- **Email:** `team.rafter@gmail.com`
- **Include:** endpoint/path, reproduction steps, request ID (`X-Request-Id`) if available, and potential impact.
- **Target Response:** initial acknowledgement within **48 hours**; remediation plan based on severity.

## Implemented Baseline Controls

- **Authentication:** Cryptographic Supabase JWT verification (`jose` JWKS / issuer / audience / expiry check); query-string tokens rejected.
- **Authorization:** Server-enforced ownership, visibility (`PUBLIC` / `CONNECTIONS` / `PRIVATE`), company membership, bidirectional blocks, and role checks (`USER` / `MODERATOR` / `ADMIN`).
- **Upload Security:** Presigned S3 URLs with MIME + extension + byte-size allowlists, server-generated owner-scoped random object keys, `HeadObject` verification, and owner prefix checks on profile, post, company, resume, and message attachments.
- **Input & Error Safety:** Zod `.strict()` schemas rejecting unknown fields (mass-assignment protection), plain-text HTML rejection, bounded body parsers (`256kb`), parameterized Prisma ORM queries, and uniform error envelopes that hide stack traces in production.
- **Logging:** Structured Pino JSON logs with automatic redaction for `Authorization`, cookies, tokens, passwords, OTPs, secrets, and signed URLs.
- **Rate Limiting:** Per-route-class limiters (`read`, `write`, `strict`) plus per-conversation messaging limiter.
- **Supply Chain:** Weekly Dependabot updates and `npm audit --omit=dev --audit-level=high` reported in CI.

## Known Dependency Advisories (Tracked)
- `zod <4.6.6` (`GHSA-mrhx-c7xc-m3w5`): Tracked for planned Zod v4 major migration; mitigated in the interim by Express `256kb` body-size limit (`express.json({ limit: "256kb" })`) and bounded array/string lengths on schemas.
- Transitive `prisma` CLI dependencies (`deepmerge-ts`, `effect` via `@prisma/config`): Run `npm audit fix` during routine dependency maintenance and verify `prisma generate` + tests.
