# RAFTER Data Model & Scaling Roadmap (Phases 16–18)

## Core Entities (`public` schema on Supabase PostgreSQL)
- **Identity & Privacy:** `profiles` (synced from `auth.users` via `on_auth_user_created` trigger), `user_settings`, `blocks`, `reports`, `audit_events`.
- **Social Graph & Feed:** `connections` (canonical `pair_key`), `posts`, `post_media`, `comments` (1-level replies), `reactions` (unique per post/user).
- **Careers:** `companies`, `company_members`, `jobs` (`DRAFT`/`PUBLISHED`/`CLOSED`), `job_applications` (unique per job/applicant).
- **Events & Learning:** `events`, `event_registrations` (capacity-checked), `courses`.
- **Messaging & Notifications:** `conversations` (canonical `direct_pair_key`), `conversation_members` (`last_read_at` cursor), `messages` (`client_message_id` idempotency), `message_attachments`, `notifications` (`dedupe_key`).
- **Storage:** `uploads` (server-generated S3 keys, `PENDING`/`COMPLETED`/`DELETED`).

## Scaling Roadmap (Phase 18)

### Stage 1: 0–100 users (Current)
- One Express modular monolith container (`ECS on EC2` budget mode or single `Fargate` task).
- Supabase PostgreSQL (Session Pooler) + Supabase Auth + Supabase Realtime (optional).
- S3 presigned uploads + Amazon SES (when domain verified) + CloudWatch logs (14-day retention).
- In-memory rate limiting, cursor pagination, no Redis/Kubernetes/NAT Gateway.

### Stage 2: 100–1,000 users
- Measure P95 latency and slow SQL queries (`EXPLAIN ANALYZE`).
- Upgrade Supabase plan and tune connection pool size before adding tasks.
- Consider ALB + 2 tasks only when availability requirements justify fixed cost.
- Switch rate limiter store to Redis (ElastiCache) when scaling beyond 1 task.

### Stage 3: 1,000–10,000+ users
- Introduce Amazon SQS for async email, notifications, and media processing workers.
- Add CloudFront CDN in front of public S3 media prefixes.
- Add shared Socket.IO adapter / managed realtime layer if running multi-task websockets.
- Evaluate dedicated search only when PostgreSQL search is measurably insufficient.
