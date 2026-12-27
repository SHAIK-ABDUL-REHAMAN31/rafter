# RAFTER Data Model, Retention & Backup Guide

Companion to `backend/prisma/schema.prisma` and versioned SQL migrations in `backend/prisma/migrations/`.

## 1. Migrations Applied
1. `202612250001_init` — Profiles, settings, connections, posts, post media, comments, reactions, companies, company members, jobs, job applications, notifications, blocks, reports, audit events.
2. `202612260002_phases_6_to_10` — Messaging (`conversations`, `conversation_members`, `messages`, `message_attachments`), uploads (`uploads`), and `on_auth_user_created` trigger syncing `auth.users` → `public.profiles`.
3. `202612270003_events_and_courses` — Events, event registrations, and courses.

## 2. Core Entities & Constraints

| Table | Primary Key | Key Constraints / Indexes |
| --- | --- | --- |
| `profiles` | `id UUID` (= `auth.users.id`) | `UNIQUE(username)`, `is_active`, `profile_visibility` |
| `user_settings` | `user_id UUID` (FK `profiles.id`) | `email_notifications`, `push_notifications`, `privacy_settings JSONB` |
| `connections` | `id UUID` | `UNIQUE(pair_key)` canonical sorted user pair; indexes on `(requester_id, status)`, `(recipient_id, status)` |
| `posts` | `id UUID` | Soft delete (`deleted_at`); indexes `(author_id, created_at DESC)`, `(created_at DESC)` |
| `post_media` | `id UUID` | `s3_key` scoped to `uploads/post_media/<ownerId>/` |
| `comments` | `id UUID` | Optional 1-level `parent_comment_id`; soft delete (`deleted_at`); index `(post_id, created_at)` |
| `reactions` | `id UUID` | `UNIQUE(post_id, user_id)`; index `(post_id)` |
| `companies` | `id UUID` | `UNIQUE(slug)`, `logo_key` scoped to owner |
| `company_members` | `(company_id, user_id)` | Role `ADMIN` / `RECRUITER` |
| `jobs` | `id UUID` | `status` (`DRAFT` / `PUBLISHED` / `CLOSED`); indexes `(status, created_at DESC)`, `(company_id, status)` |
| `job_applications` | `id UUID` | `UNIQUE(job_id, applicant_id)`; resume stored in private S3 under `uploads/resume/<applicantId>/` |
| `notifications` | `id UUID` | `UNIQUE(dedupe_key)` (nullable); indexes `(recipient_id, created_at DESC)`, `(recipient_id, read_at)` |
| `conversations` | `id UUID` | `UNIQUE(direct_pair_key)` for 1:1 chats |
| `conversation_members` | `(conversation_id, user_id)` | Per-member read cursor `last_read_at` |
| `messages` | `id UUID` | `client_message_id` idempotency; soft delete (`deleted_at`) |
| `message_attachments` | `id UUID` | `s3_key` scoped to `uploads/message_attachment/<senderId>/` |
| `uploads` | `id UUID` | `UNIQUE(s3_key)`, lifecycle `PENDING` → `COMPLETED` / `DELETED` |
| `events` / `event_registrations` | `id UUID` | `UNIQUE(event_id, user_id)` on registrations; capacity checked in transaction |
| `courses` | `id UUID` | `status` (`DRAFT` / `PUBLISHED` / `ARCHIVED`) |
| `blocks` | `(blocker_id, blocked_id)` | Bidirectional exclusion enforced across profiles, posts, feed, reactions, comments, connections, messaging |
| `reports` | `id UUID` | Status lifecycle `OPEN` → `REVIEWING` → `RESOLVED` / `DISMISSED` |
| `audit_events` | `id UUID` | Append-only security/moderation audit trail (no secrets or message bodies) |

## 3. Row Level Security (RLS)
- Policies live in `database/policies/row-level-security/001_rls_policies.sql` as defense-in-depth if direct Supabase client queries are ever enabled.
- All Express API access runs server-side via Prisma and explicitly enforces ownership, visibility, company membership, blocks, and roles in `src/core/policies/authorization.ts` and each module service.

## 4. Retention & Deletion Policy
- **Account deactivation (`POST /api/v1/me/deactivate`):** immediately sets `profiles.is_active = false`, blocking API access on the next request.
- **Hard deletion requests:** delete user-owned S3 objects under `uploads/*/<userId>/*`, then run cascading deletion on `profiles` / `auth.users` while preserving anonymized `audit_events` for security integrity.
- **Abandoned uploads:** run `npm run uploads:cleanup` (default threshold: `60` minutes, batch size `100`) on a scheduled cron/EventBridge task to remove stale `PENDING` objects from S3 and mark records `DELETED`.
- **Job resumes:** private S3 objects accessible only via short-lived presigned download URLs (`S3_DOWNLOAD_URL_TTL_SECONDS`, default `300s`) after verifying applicant or authorized recruiter ownership.

## 5. Backups & Restore Verification
- **RPO / RTO target (0–1,000 users):** RPO ≤ 24h (daily backups / Supabase plan backups), RTO ≤ 2h.
- **Manual / scheduled logical backup (for test restore verification):**
  ```bash
  pg_dump "$DATABASE_URL" --format=custom --no-owner --file="rafter-backup-$(date +%Y%m%d).dump"
  ```
- **Restore verification on a clean staging database:**
  ```bash
  pg_restore --clean --if-exists --no-owner --dbname="$STAGING_DATABASE_URL" rafter-backup-YYYYMMDD.dump
  ```
- After restore, run `npx prisma migrate status` and smoke-test `/health`, `/ready`, and read endpoints before signing off.
