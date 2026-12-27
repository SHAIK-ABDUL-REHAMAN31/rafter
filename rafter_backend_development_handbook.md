# RAFTER — Complete Backend Development Handbook
## Phase-by-phase implementation, AWS deployment, security, testing, and scaling

**Project:** Rafter  
**Document type:** Backend engineering build plan / implementation checklist  
**Starting scale:** 0–100 users  
**Frontend:** Next.js hosted on Vercel  
**Backend:** Node.js + Express + TypeScript  
**Container runtime:** Amazon ECS + AWS Fargate  
**Container registry:** Amazon ECR  
**Database:** Supabase PostgreSQL  
**Authentication:** Supabase Auth, with backend JWT verification  
**Object storage:** Amazon S3  
**Logs and monitoring:** Amazon CloudWatch  
**CI/CD:** GitHub Actions  
**Region preference:** AWS Mumbai (`ap-south-1`) where service availability and pricing fit  
**Cost target:** Keep initial recurring infrastructure as low as practical; previously stated goal is roughly ₹500–₹1,000/month. This is a target, not a guaranteed AWS bill.

> **Important cost note:** AWS credits are not the same as a permanently free architecture. Fargate, an Application Load Balancer, NAT Gateway, CloudWatch logs, public IPv4, data transfer, and other resources may incur charges. Check current pricing, credit eligibility, expiry, and billing in your AWS account before deploying. Avoid creating a NAT Gateway by default. Set billing alerts before launching production resources.

---

# Table of Contents

- [Phase 0 — Scope, architecture, and account preparation](#phase-0--scope-architecture-and-account-preparation)
- [Phase 1 — Repository, TypeScript, and backend foundation](#phase-1--repository-typescript-and-backend-foundation)
- [Phase 2 — Supabase database and data model](#phase-2--supabase-database-and-data-model)
- [Phase 3 — Authentication, authorization, and user profiles](#phase-3--authentication-authorization-and-user-profiles)
- [Phase 4 — Core Rafter APIs](#phase-4--core-rafter-apis)
- [Phase 5 — Posts, feeds, reactions, and comments](#phase-5--posts-feeds-reactions-and-comments)
- [Phase 6 — Connections, follows, and professional relationships](#phase-6--connections-follows-and-professional-relationships)
- [Phase 7 — Jobs, applications, and company profiles](#phase-7--jobs-applications-and-company-profiles)
- [Phase 8 — Notifications and email](#phase-8--notifications-and-email)
- [Phase 9 — Messaging and realtime features](#phase-9--messaging-and-realtime-features)
- [Phase 10 — S3 file uploads](#phase-10--s3-file-uploads)
- [Phase 11 — Security, abuse prevention, and privacy](#phase-11--security-abuse-prevention-and-privacy)
- [Phase 12 — Testing and quality gates](#phase-12--testing-and-quality-gates)
- [Phase 13 — Docker and local development](#phase-13--docker-and-local-development)
- [Phase 14 — AWS IAM, networking, ECR, and ECS/Fargate](#phase-14--aws-iam-networking-ecr-and-ecsfargate)
- [Phase 15 — CI/CD and deployment](#phase-15--cicd-and-deployment)
- [Phase 16 — Observability, backups, and operations](#phase-16--observability-backups-and-operations)
- [Phase 17 — Production launch checklist](#phase-17--production-launch-checklist)
- [Phase 18 — Post-launch roadmap and scaling](#phase-18--post-launch-roadmap-and-scaling)
- [Suggested repository structure](#suggested-repository-structure)
- [Environment variables](#environment-variables)
- [API conventions and endpoint inventory](#api-conventions-and-endpoint-inventory)
- [Definition of done](#definition-of-done)

---

# Phase 0 — Scope, architecture, and account preparation

## 0.1 Decide the first release scope

Do not build every Rafter feature before the first deployment. Start with a working, secure backend and release features in slices.

### MVP features
- [ ] Health endpoint and API versioning
- [ ] Supabase authentication integration
- [ ] User profile read/update
- [ ] Public profile viewing with privacy controls
- [ ] Connections or follows
- [ ] Create, edit, delete posts
- [ ] Paginated feed
- [ ] Reactions and comments
- [ ] Basic notification records
- [ ] Job listing and job detail
- [ ] Job application submission
- [ ] S3 avatar and post-image uploads
- [ ] Admin/moderation foundation
- [ ] Logging, error handling, rate limits, tests
- [ ] Docker deployment to AWS

### Defer until the core works
- [ ] Full chat product with read receipts, typing indicators, presence, and media
- [ ] Redis and distributed caching
- [ ] Dedicated search engine
- [ ] Microservices
- [ ] Kubernetes / EKS
- [ ] Complex recommendation engine
- [ ] Video processing/transcoding
- [ ] Multi-region infrastructure
- [ ] Advanced analytics pipeline
- [ ] Event bus and large-scale queue architecture

## 0.2 Architecture

```text
Browser / Mobile client
        |
        v
Next.js frontend on Vercel
        |
        | HTTPS / JSON / Bearer access token
        v
AWS API endpoint
  - Initial: ECS/Fargate task endpoint or a suitable low-cost stable endpoint
  - Production option: Application Load Balancer -> ECS service
        |
        v
Node.js + Express + TypeScript API
        |
        +---- Supabase PostgreSQL
        |       - app data
        |       - Auth identity / Supabase Auth
        |
        +---- Amazon S3
        |       - avatars
        |       - post media
        |       - resumes / attachments
        |
        +---- CloudWatch
        |       - logs
        |       - metrics / alarms
        |
        +---- SES or existing email provider (later)
```

## 0.3 Make the database decision explicit

Supabase remains the PostgreSQL provider. The Node backend should access the database using a server-side connection or Supabase server client. Do not expose database credentials or a Supabase service-role key to the browser.

Choose one primary data-access approach:
- **Recommended for a conventional Node API:** PostgreSQL + Prisma or Drizzle ORM, using a server-only database connection.
- **Alternative:** Supabase JS server client for queries and Storage/Auth integration.

Avoid mixing multiple query patterns without a reason. Keep authorization and validation in the backend even if Supabase Row Level Security is enabled.

## 0.4 AWS account preparation

- [ ] Enable MFA on the AWS root account.
- [ ] Do not create daily-use root access keys.
- [ ] Confirm account Free Tier / credit details and expiry.
- [ ] Review Billing and Cost Management.
- [ ] Create a budget and billing alerts.
- [ ] Pick a region, preferably Mumbai if appropriate.
- [ ] Check the region has the required ECS, Fargate, ECR, S3, CloudWatch, ALB, and networking features.
- [ ] Keep a written list of every AWS resource created.
- [ ] Set a deletion plan for test resources.
- [ ] Do not create NAT Gateway unless there is a documented need.

## 0.5 Cost guardrails

- [ ] Start with one backend task.
- [ ] Avoid running staging and production continuously if credits are limited.
- [ ] Set CloudWatch log retention to 7–14 days initially.
- [ ] Avoid expensive load balancer / NAT / managed cache resources until needed.
- [ ] Use S3 lifecycle policies if uploads or logs accumulate.
- [ ] Monitor Fargate task hours, public IPv4, data transfer, ALB, and logs.
- [ ] Check Supabase Free plan limits and project pause/availability policies.

**Phase 0 completion:** Scope is written, architecture chosen, accounts secured, budget alerts enabled, and MVP backlog prioritized.

---

# Phase 1 — Repository, TypeScript, and backend foundation

## 1.1 Create repository

Suggested repository name: `rafter-backend`

```bash
mkdir rafter-backend
cd rafter-backend
git init
npm init -y
```

## 1.2 Install runtime dependencies

Example starting dependencies; check current compatible versions before installing:

```bash
npm install express cors helmet dotenv zod pino pino-http
npm install @supabase/supabase-js
```

If using Prisma:

```bash
npm install @prisma/client
npm install -D prisma
```

Development dependencies:

```bash
npm install -D typescript tsx @types/node @types/express
npm install -D @types/cors eslint prettier
npm install -D vitest supertest @types/supertest
```

For security-sensitive packages, use maintained releases and run dependency audits regularly.

## 1.3 Configure TypeScript

```bash
npx tsc --init
```

Recommended principles:
- [ ] Strict type checking enabled.
- [ ] Use a `src/` directory.
- [ ] Compile to `dist/` for production.
- [ ] Avoid `any`; use schemas and explicit types.
- [ ] Keep runtime config validation separate from business logic.

Suggested `package.json` scripts:

```json
{
  "scripts": {
    "dev": "tsx watch src/server.ts",
    "build": "tsc",
    "start": "node dist/server.js",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "test:watch": "vitest",
    "lint": "eslint .",
    "format": "prettier --write ."
  }
}
```

Adjust `tsconfig.json` and ESLint configuration for the current versions of TypeScript and ESLint.

## 1.4 Build application entry points

Create:
- `src/app.ts` — configure Express middleware and routes
- `src/server.ts` — start listener and graceful shutdown
- `src/config/env.ts` — parse and validate environment
- `src/routes/health.routes.ts` — liveness/readiness endpoints

Health endpoints:
- `GET /health` — process is alive; no secrets or detailed infrastructure data
- `GET /ready` — app can accept traffic; optionally checks essential dependencies with a short timeout

Do not make the liveness endpoint fail because a nonessential provider is temporarily unavailable. Keep readiness checks bounded so they don't overload Supabase.

## 1.5 Middleware order

A sensible order:

1. Request ID / correlation ID
2. Structured HTTP logging (redact credentials)
3. Helmet security headers
4. CORS with an explicit frontend origin allowlist
5. JSON body parser with a reasonable size limit
6. Rate-limit middleware on sensitive routes
7. Routes
8. 404 handler
9. Central error handler

- [ ] Set body size limits.
- [ ] Never log Authorization headers, passwords, OTPs, tokens, or signed URLs.
- [ ] Return consistent JSON error shapes.
- [ ] Ensure async errors reach the error handler.
- [ ] Do not expose stack traces in production.

Example error response:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "requestId": "..."
  }
}
```

**Phase 1 completion:** Local API starts, TypeScript builds, health endpoints work, lint/test scripts run, and configuration errors fail clearly at startup.

---

# Phase 2 — Supabase database and data model

## 2.1 Database principles

- [ ] Use UUID primary keys for application entities.
- [ ] Use `timestamptz` for timestamps and UTC internally.
- [ ] Add foreign keys and indexes.
- [ ] Add uniqueness constraints to prevent duplicate relationships/reactions.
- [ ] Use transactions for multi-step operations.
- [ ] Keep large media in S3, not PostgreSQL byte columns.
- [ ] Use cursor pagination for feeds and message histories.
- [ ] Define deletion, retention, and privacy behavior before launch.
- [ ] Use migrations in source control.
- [ ] Never edit production schema casually through the dashboard without a migration.

## 2.2 Core tables

This is a starting schema; adjust it to Rafter's exact product rules.

### `profiles`
- `id UUID PRIMARY KEY` — same identity as Supabase Auth user ID
- `username TEXT UNIQUE`
- `display_name TEXT`
- `headline TEXT`
- `bio TEXT`
- `avatar_key TEXT NULL`
- `cover_key TEXT NULL`
- `location TEXT NULL`
- `website_url TEXT NULL`
- `profile_visibility TEXT`
- `created_at TIMESTAMPTZ`
- `updated_at TIMESTAMPTZ`

### `user_settings`
- `user_id UUID PRIMARY KEY REFERENCES profiles(id)`
- `email_notifications BOOLEAN`
- `push_notifications BOOLEAN`
- `privacy_settings JSONB`
- `created_at TIMESTAMPTZ`
- `updated_at TIMESTAMPTZ`

### `connections`
- `id UUID PRIMARY KEY`
- `requester_id UUID REFERENCES profiles(id)`
- `recipient_id UUID REFERENCES profiles(id)`
- `status TEXT` — pending, accepted, rejected, cancelled
- `created_at TIMESTAMPTZ`
- `updated_at TIMESTAMPTZ`
- Unique rule: one active relationship per user pair; enforce canonical pair or application logic with DB constraints.

### `posts`
- `id UUID PRIMARY KEY`
- `author_id UUID REFERENCES profiles(id)`
- `body TEXT`
- `visibility TEXT`
- `created_at TIMESTAMPTZ`
- `updated_at TIMESTAMPTZ`
- `deleted_at TIMESTAMPTZ NULL`

### `post_media`
- `id UUID PRIMARY KEY`
- `post_id UUID REFERENCES posts(id)`
- `owner_id UUID REFERENCES profiles(id)`
- `s3_key TEXT`
- `media_type TEXT`
- `size_bytes BIGINT`
- `created_at TIMESTAMPTZ`

### `comments`
- `id UUID PRIMARY KEY`
- `post_id UUID REFERENCES posts(id)`
- `author_id UUID REFERENCES profiles(id)`
- `parent_comment_id UUID NULL REFERENCES comments(id)`
- `body TEXT`
- `created_at TIMESTAMPTZ`
- `updated_at TIMESTAMPTZ`
- `deleted_at TIMESTAMPTZ NULL`

### `reactions`
- `id UUID PRIMARY KEY`
- `post_id UUID REFERENCES posts(id)`
- `user_id UUID REFERENCES profiles(id)`
- `reaction_type TEXT`
- `created_at TIMESTAMPTZ`
- Unique: `(post_id, user_id)`

### `companies`
- `id UUID PRIMARY KEY`
- `name TEXT`
- `slug TEXT UNIQUE`
- `description TEXT`
- `logo_key TEXT NULL`
- `website_url TEXT NULL`
- `created_by UUID REFERENCES profiles(id)`
- `created_at TIMESTAMPTZ`
- `updated_at TIMESTAMPTZ`

### `jobs`
- `id UUID PRIMARY KEY`
- `company_id UUID REFERENCES companies(id)`
- `created_by UUID REFERENCES profiles(id)`
- `title TEXT`
- `description TEXT`
- `location TEXT`
- `employment_type TEXT`
- `workplace_type TEXT`
- `salary_min NUMERIC NULL`
- `salary_max NUMERIC NULL`
- `currency TEXT NULL`
- `status TEXT` — draft, published, closed
- `created_at TIMESTAMPTZ`
- `updated_at TIMESTAMPTZ`

### `job_applications`
- `id UUID PRIMARY KEY`
- `job_id UUID REFERENCES jobs(id)`
- `applicant_id UUID REFERENCES profiles(id)`
- `resume_key TEXT NULL`
- `cover_letter TEXT NULL`
- `status TEXT`
- `created_at TIMESTAMPTZ`
- Unique: `(job_id, applicant_id)` unless repeat applications are an explicit feature.

### `notifications`
- `id UUID PRIMARY KEY`
- `recipient_id UUID REFERENCES profiles(id)`
- `actor_id UUID NULL REFERENCES profiles(id)`
- `type TEXT`
- `entity_type TEXT`
- `entity_id UUID NULL`
- `payload JSONB` — only safe, non-sensitive display data
- `read_at TIMESTAMPTZ NULL`
- `created_at TIMESTAMPTZ`

### Moderation / trust tables
- `blocks(blocker_id, blocked_id, created_at)`
- `reports(id, reporter_id, target_type, target_id, reason, status, created_at)`
- `audit_events(id, actor_id, action, target_type, target_id, metadata, created_at)` — avoid sensitive payloads

## 2.3 Database indexes

Create indexes based on actual query patterns:
- [ ] `profiles(username)`
- [ ] `posts(author_id, created_at DESC)`
- [ ] `posts(created_at DESC)` where public feed needs it
- [ ] `comments(post_id, created_at)`
- [ ] `reactions(post_id)`
- [ ] `connections(requester_id, status)`
- [ ] `connections(recipient_id, status)`
- [ ] `jobs(status, created_at DESC)`
- [ ] `jobs(company_id, status)`
- [ ] `job_applications(job_id)`
- [ ] `job_applications(applicant_id, created_at DESC)`
- [ ] `notifications(recipient_id, created_at DESC)`
- [ ] `notifications(recipient_id, read_at)`

Use `EXPLAIN ANALYZE` against realistic queries before adding many indexes. Indexes improve reads but increase write and storage costs.

## 2.4 Row Level Security (RLS)

If browser clients query Supabase directly:
- [ ] Enable RLS on user-owned/private tables.
- [ ] Write explicit policies for select/insert/update/delete.
- [ ] Test policies using separate user identities.
- [ ] Keep service-role credentials backend-only.

If all application data goes through the Node API, the API still must enforce ownership and authorization. RLS can be an additional safety layer, but do not assume it automatically protects queries made with privileged server credentials.

**Phase 2 completion:** Versioned migrations create the schema, indexes and constraints exist, RLS policy decisions are documented, and database access is tested.

---

# Phase 3 — Authentication, authorization, and user profiles

## 3.1 Authentication flow

Preferred flow with Supabase Auth:

1. User signs up or signs in through the frontend using Supabase Auth.
2. Supabase issues an access token.
3. Frontend calls Rafter API with `Authorization: Bearer <access-token>`.
4. Backend verifies the token using a supported, secure Supabase JWT verification method.
5. Backend extracts the trusted user ID (`sub`).
6. Backend loads application profile/role when needed.
7. Backend checks permissions before executing the operation.

Never trust a user ID supplied in the request body as the identity of the caller.

## 3.2 Backend auth middleware

- [ ] Parse Bearer token safely.
- [ ] Verify signature, issuer, audience, expiry and required claims using Supabase's supported verification approach.
- [ ] Reject missing, invalid, expired or malformed tokens with `401`.
- [ ] Attach verified user identity to request context.
- [ ] Avoid decoding a JWT without verifying it.
- [ ] Do not accept a token from query strings.
- [ ] Keep admin/service credentials out of client code.
- [ ] Add tests for expired token, wrong issuer, malformed token, and missing token.

## 3.3 Authorization

Implement reusable policy helpers:
- `requireAuthenticatedUser`
- `requireRole`
- `requireResourceOwner`
- `requireCompanyMember`
- `requireJobOwner`
- `requireNotBlocked`

Rules:
- A user can update their own profile, not someone else's.
- A user can edit/delete only their own post unless moderation policy applies.
- Only authorized company members can manage company jobs.
- A user cannot read private content simply by guessing an ID.
- Admin privileges must come from trusted server-managed role data, not client-submitted values.

## 3.4 Profile APIs

- [ ] `GET /api/v1/me`
- [ ] `PATCH /api/v1/me`
- [ ] `GET /api/v1/profiles/:username`
- [ ] `GET /api/v1/profiles/:id/posts`
- [ ] `PATCH /api/v1/me/settings`
- [ ] Username availability check with rate limits
- [ ] Profile visibility and blocked-user checks

Validation:
- Username normalized to a consistent lowercase form.
- Restrict allowed characters and length.
- Display name and bio have max lengths.
- Website URL parsed and validated.
- Avoid allowing arbitrary HTML in profile fields.
- Validate all request bodies with Zod or equivalent.

**Phase 3 completion:** Authentication is verified server-side, ownership rules are tested, profile CRUD works, and private profile data is protected.

---

# Phase 4 — Core Rafter APIs

## 4.1 API standards

- Prefix: `/api/v1`
- JSON request and response bodies.
- Use plural resource names.
- Use HTTP status codes consistently.
- Include request ID in errors and logs.
- Validate query params, path params, and body.
- Use cursor pagination for large collections.
- Keep API documentation in OpenAPI/Swagger or a versioned Markdown file.
- Don't return database internals, secrets, or unfiltered rows.

## 4.2 Standard pagination

Example:

```http
GET /api/v1/posts?limit=20&cursor=<opaque-cursor>
```

Response:

```json
{
  "data": [],
  "page": {
    "nextCursor": null,
    "hasMore": false
  }
}
```

- [ ] Default page size 20.
- [ ] Maximum page size 50 unless a route has a justified different limit.
- [ ] Cursor is opaque or safely constructed from stable ordering keys.
- [ ] Sort by a stable combination such as `created_at` and `id`.
- [ ] Avoid large `OFFSET` pagination on frequently growing feeds.

## 4.3 Validation and errors

- [ ] Validate every public input.
- [ ] Reject unknown fields where appropriate.
- [ ] Normalize search and username inputs.
- [ ] Use a central error catalog.
- [ ] Return `400` for malformed input, `401` for unauthenticated, `403` for forbidden, `404` for missing resources, `409` for conflicts, `429` for rate limits, and `500` for unexpected failures.
- [ ] Never send SQL errors or stack traces to clients.

**Phase 4 completion:** API conventions are documented and applied consistently across all modules.

---

# Phase 5 — Posts, feeds, reactions, and comments

## 5.1 Posts

- [ ] Create post
- [ ] Fetch post by ID
- [ ] Update own post
- [ ] Soft-delete own post
- [ ] Enforce content and attachment limits
- [ ] Enforce visibility rules
- [ ] Check block/mute rules
- [ ] Store media references separately from post text

Suggested endpoints:

```text
POST   /api/v1/posts
GET    /api/v1/posts/:postId
PATCH  /api/v1/posts/:postId
DELETE /api/v1/posts/:postId
GET    /api/v1/feed
GET    /api/v1/profiles/:username/posts
```

## 5.2 Feed

Start with a straightforward database query:
- Recent posts from followed/connected users.
- Public posts if product rules permit.
- Stable cursor pagination.
- Exclude deleted posts and blocked users.
- Apply visibility and moderation checks.

Do not begin with a complex ranking engine. Measure query performance and user engagement first.

## 5.3 Reactions

- [ ] Add reaction
- [ ] Change reaction type
- [ ] Remove reaction
- [ ] Count reactions
- [ ] Unique DB constraint prevents duplicate reactions
- [ ] Use a transaction or atomic upsert where necessary

## 5.4 Comments

- [ ] Create comment
- [ ] List comments with cursor
- [ ] Edit own comment
- [ ] Delete own comment
- [ ] Support limited nesting or replies
- [ ] Validate comment length
- [ ] Rate-limit comment creation
- [ ] Prevent interaction with inaccessible/deleted posts

**Phase 5 completion:** Posts, feed, reactions and comments work with authorization, pagination, validation and tests.

---

# Phase 6 — Connections, follows, and professional relationships

Define whether Rafter uses:
- **Connections:** mutual acceptance required.
- **Follows:** one-way relationship.
- Both, if product requirements justify them.

## Connection lifecycle
1. User A sends request to User B.
2. System prevents self-requests and duplicate requests.
3. User B accepts, rejects, or ignores.
4. Either user may disconnect.
5. Blocks override connection and visibility behavior.

Endpoints:

```text
POST   /api/v1/connections/requests
GET    /api/v1/connections/requests/incoming
GET    /api/v1/connections/requests/outgoing
POST   /api/v1/connections/requests/:requestId/accept
POST   /api/v1/connections/requests/:requestId/reject
DELETE /api/v1/connections/:userId
GET    /api/v1/connections
```

- [ ] Validate both users exist.
- [ ] Prevent duplicate requests.
- [ ] Enforce state transitions.
- [ ] Use database constraints and transactions.
- [ ] Add notification for request and acceptance.
- [ ] Handle blocks and account deactivation.
- [ ] Paginate connections.
- [ ] Avoid returning email or private profile fields.

**Phase 6 completion:** Connection lifecycle is correct under repeated requests, race conditions, and authorization tests.

---

# Phase 7 — Jobs, applications, and company profiles

## 7.1 Companies

- [ ] Create company profile with appropriate permissions.
- [ ] Update company profile only by authorized members.
- [ ] Add company membership/role model if multiple recruiters are supported.
- [ ] Verify company ownership or establish moderation workflow.
- [ ] Store logo and media keys in S3.

## 7.2 Job postings

- [ ] Create draft job.
- [ ] Publish job.
- [ ] Edit job.
- [ ] Close job.
- [ ] List and search jobs.
- [ ] Filter by location, workplace type, employment type, and date.
- [ ] Validate salary range and currency.
- [ ] Prevent unauthorized job edits.
- [ ] Add moderation/reporting for fraudulent jobs.

## 7.3 Applications

- [ ] Apply to a job.
- [ ] Prevent duplicate applications.
- [ ] Allow resume attachment through S3.
- [ ] Applicant can see own application status.
- [ ] Authorized recruiter can see applications for their job.
- [ ] Restrict resume downloads with authorization/presigned URLs.
- [ ] Define retention and deletion policy for resumes.
- [ ] Never expose applicants' private data to other applicants.

Endpoints:

```text
POST   /api/v1/companies
GET    /api/v1/companies/:companyId
PATCH  /api/v1/companies/:companyId
POST   /api/v1/jobs
GET    /api/v1/jobs
GET    /api/v1/jobs/:jobId
PATCH  /api/v1/jobs/:jobId
POST   /api/v1/jobs/:jobId/publish
POST   /api/v1/jobs/:jobId/close
POST   /api/v1/jobs/:jobId/applications
GET    /api/v1/me/applications
GET    /api/v1/jobs/:jobId/applications
PATCH  /api/v1/applications/:applicationId/status
```

**Phase 7 completion:** Job creation, discovery and application flow works with recruiter/applicant access controls.

---

# Phase 8 — Notifications and email

## 8.1 In-app notifications

Create a notification record for:
- Connection request
- Connection accepted
- Comment on post
- Reaction on post
- Job application received
- Application status changed
- Direct message, when messaging is implemented

Endpoints:

```text
GET    /api/v1/notifications
PATCH  /api/v1/notifications/:notificationId/read
POST   /api/v1/notifications/read-all
```

- [ ] Notifications are scoped to recipient.
- [ ] Use pagination.
- [ ] Avoid duplicate notifications on retries.
- [ ] Store safe display payloads, not confidential content.
- [ ] Add notification preferences.
- [ ] Support unread count.
- [ ] Consider aggregation for high-volume activity later.

## 8.2 Email

Initially use the existing Supabase Auth email workflow for auth-related mail if it meets product needs.

Later, Amazon SES can be used for product emails:
- Welcome email
- Connection email
- Job alerts
- Application updates
- Digest emails

SES checklist:
- [ ] Verify sending domain.
- [ ] Configure SPF and DKIM.
- [ ] Configure DMARC.
- [ ] Request production access if account is in SES sandbox.
- [ ] Use a queue or retry strategy for noncritical emails.
- [ ] Track bounces and complaints.
- [ ] Respect opt-outs and notification preferences.
- [ ] Never send mail synchronously inside a user-facing API request if it can be delayed.

**Phase 8 completion:** In-app notifications work; email provider is configured only when needed, with bounce and opt-out handling.

---

# Phase 9 — Messaging and realtime features

Do not build a full chat platform before core profiles, connections and security are stable.

## 9.1 Data model

Potential tables:
- `conversations`
- `conversation_members`
- `messages`
- `message_attachments`
- `message_reads` or a per-member read cursor
- `blocks`

Example:
- `conversations(id, type, created_at)`
- `conversation_members(conversation_id, user_id, joined_at, last_read_at)`
- `messages(id, conversation_id, sender_id, body, created_at, edited_at, deleted_at)`

## 9.2 Chat requirements

- [ ] Create/get conversation
- [ ] Verify caller is a conversation member
- [ ] Send message
- [ ] Fetch history with cursor
- [ ] Mark read using a cursor/timestamp
- [ ] Edit/delete according to policy
- [ ] Validate text and attachment size
- [ ] Rate-limit message creation
- [ ] Block/report users
- [ ] Prevent unauthorized conversation ID access
- [ ] Persist messages before broadcasting
- [ ] Add idempotency where client retries may duplicate sends

## 9.3 Realtime implementation options

For an early release, consider Supabase Realtime if its plan, limits, security and usage fit the app.

If using Socket.IO on ECS:
- [ ] Authenticate socket connections with verified tokens.
- [ ] Authorize room membership server-side.
- [ ] Use one task only at first if the feature is low-volume.
- [ ] Understand that scaling to multiple tasks requires a shared adapter/backplane and sticky-connection/load-balancer considerations.
- [ ] Do not rely on in-memory presence or message state across task restarts.
- [ ] Persist messages in PostgreSQL.
- [ ] Reconnect clients and fetch missed messages.
- [ ] Configure idle timeouts and connection limits.
- [ ] Test task replacement and reconnect behavior.

Redis or a managed realtime service is a later scaling decision, not a required first-day AWS service.

**Phase 9 completion:** Messages persist, membership is enforced, clients recover from reconnects, and the realtime design is documented for multi-task scaling.

---

# Phase 10 — S3 file uploads

## 10.1 Bucket setup

Create an S3 bucket in the chosen region:
- [ ] Block public access.
- [ ] Enable encryption at rest.
- [ ] Use a clear bucket name.
- [ ] Configure lifecycle rules if required.
- [ ] Configure CORS only for the exact frontend origins and required methods/headers.
- [ ] Keep bucket policy restrictive.
- [ ] Avoid public write access.
- [ ] Consider versioning if accidental deletion recovery is important and cost is acceptable.

## 10.2 Upload flow with presigned URLs

1. Frontend requests upload permission from backend.
2. Backend authenticates user.
3. Backend validates file type, size, purpose, and ownership.
4. Backend generates a short-lived presigned S3 upload URL.
5. Frontend uploads directly to S3.
6. Frontend calls backend to finalize the upload.
7. Backend verifies expected metadata where feasible and stores the S3 object key in PostgreSQL.
8. Media is served using an appropriate signed access path or controlled CDN.

Endpoints:

```text
POST /api/v1/uploads/presign
POST /api/v1/uploads/complete
DELETE /api/v1/uploads/:uploadId
```

## 10.3 Upload security

- [ ] Allow only approved MIME types.
- [ ] Validate file extension and actual file type where possible.
- [ ] Set a maximum file size per upload purpose.
- [ ] Use random object keys; don't trust client-supplied paths.
- [ ] Use short expiry for presigned URLs.
- [ ] Restrict key prefix by user or resource.
- [ ] Prevent a user from overwriting another user's file.
- [ ] Consider image resizing and malware scanning as later jobs.
- [ ] Clean up abandoned uploads.
- [ ] Avoid storing presigned URLs permanently in the database; store object keys.

**Phase 10 completion:** Private S3 uploads work through presigned URLs, with ownership, file limits, and cleanup.

---

# Phase 11 — Security, abuse prevention, and privacy

## 11.1 Baseline security

- [ ] HTTPS for all production API traffic.
- [ ] Secure CORS allowlist; no wildcard origins with credentials.
- [ ] Helmet/security headers.
- [ ] Validate all inputs.
- [ ] Parameterized SQL / safe ORM queries.
- [ ] Rate limits for auth-adjacent, search, upload, post, comment, and message endpoints.
- [ ] Correct authorization on every private resource.
- [ ] No secrets in Git, logs, images, or client bundle.
- [ ] Rotate compromised credentials.
- [ ] Dependabot or equivalent dependency update process.
- [ ] `npm audit` or equivalent vulnerability checks.
- [ ] Protect against mass assignment.
- [ ] Set reasonable API body and upload limits.
- [ ] Avoid exposing internal errors and stack traces.
- [ ] Add request IDs and security-relevant audit events.
- [ ] Keep admin operations separately authorized and logged.

## 11.2 Rate limiting

For a single instance, an in-memory limiter can be a temporary baseline, but it resets on restart and does not coordinate across multiple tasks.

For multi-task production, use a shared limiter store or edge/API gateway rate limiting. Do not claim an in-memory limit is globally enforced.

Suggested route classes:
- Auth-related and username lookup: strict
- Posts/comments/reactions: moderate
- Upload presign: strict and file-size constrained
- Search: moderate
- Read endpoints: higher but bounded
- Messaging: per-user and per-conversation limits

Choose actual values based on testing and abuse risk, not arbitrary high limits.

## 11.3 Privacy and user safety

- [ ] Privacy settings are enforced by API queries.
- [ ] Blocked users cannot access restricted interactions.
- [ ] Report flow exists for harmful content and fraudulent jobs.
- [ ] Define account deactivation and deletion behavior.
- [ ] Define how posts, messages, resumes, and media are retained/deleted.
- [ ] Avoid collecting unnecessary sensitive information.
- [ ] Keep audit logs free of secrets and private message bodies.
- [ ] Provide a process to handle security reports.
- [ ] Review applicable privacy and data protection obligations before public launch.

**Phase 11 completion:** Threat review completed, abuse controls exist, and authorization/privacy tests pass.

---

# Phase 12 — Testing and quality gates

## 12.1 Unit tests

Test:
- [ ] Validation schemas
- [ ] Business rules
- [ ] Authorization policy helpers
- [ ] Connection state transitions
- [ ] Job application rules
- [ ] Feed visibility logic
- [ ] Notification creation and deduplication

## 12.2 Integration tests

Test against a dedicated test database/project:
- [ ] Migrations apply cleanly.
- [ ] Database constraints prevent duplicates.
- [ ] Authenticated API requests work.
- [ ] Unauthorized requests fail.
- [ ] Resource ownership is enforced.
- [ ] Pagination is stable.
- [ ] Transactions roll back correctly.
- [ ] S3 signing logic is tested without exposing production credentials.

## 12.3 API security tests

- [ ] User A cannot read User B's private data.
- [ ] User A cannot edit User B's post.
- [ ] Non-company member cannot manage company jobs.
- [ ] Applicant cannot read another applicant's resume.
- [ ] Non-member cannot read a private conversation.
- [ ] Blocked user cannot perform restricted actions.
- [ ] Invalid token is rejected.
- [ ] Oversized body/file is rejected.
- [ ] Rate-limited endpoint returns `429`.
- [ ] SQL injection and unsafe input cases are covered.

## 12.4 CI quality gate

Every pull request should:
- [ ] Install dependencies from lockfile.
- [ ] Run lint.
- [ ] Run typecheck.
- [ ] Run unit tests.
- [ ] Run integration tests where practical.
- [ ] Build the production app.
- [ ] Build the Docker image.
- [ ] Scan dependencies/image if a suitable tool is configured.

**Phase 12 completion:** CI fails when quality checks fail, and critical authorization tests are automated.

---

# Phase 13 — Docker and local development

## 13.1 Dockerfile principles

Use:
- [ ] Multi-stage build.
- [ ] Small maintained base image.
- [ ] Production dependencies only in runtime stage where feasible.
- [ ] Non-root runtime user.
- [ ] No `.env` file baked into image.
- [ ] No AWS keys or Supabase secrets baked into image.
- [ ] `.dockerignore` excludes `node_modules`, `.git`, secrets, logs, and local artifacts.
- [ ] Graceful SIGTERM handling.
- [ ] Container listens on the configured port.
- [ ] Health check is supported by ECS configuration.

Example conceptual Dockerfile (adapt to your TypeScript build and package manager):

```dockerfile
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/dist ./dist
USER node
EXPOSE 3000
CMD ["node", "dist/server.js"]
```

Use a currently supported Node LTS release when building the actual image. If your project uses Prisma, include its generated client and any required runtime files in the final image.

## 13.2 Local workflow

```bash
npm install
npm run dev
npm run typecheck
npm test
npm run build
docker build -t rafter-backend:local .
docker run --rm -p 3000:3000 --env-file .env rafter-backend:local
```

- [ ] Test `/health` inside and outside the container.
- [ ] Test graceful shutdown.
- [ ] Test production build, not just `tsx watch`.
- [ ] Keep local `.env` untracked.
- [ ] Document setup in `README.md`.

**Phase 13 completion:** Backend works in a production-like Docker container locally.

---

# Phase 14 — AWS IAM, networking, ECR, and ECS/Fargate

## 14.1 Decide networking pattern

### Production pattern
- VPC with public and private subnets across availability zones.
- ALB in public subnets.
- ECS Fargate tasks in private subnets.
- Outbound access through a planned egress design.
- Security group on ALB allows HTTPS from the internet.
- ECS task security group allows application traffic only from ALB security group.
- No direct public access to database credentials or admin ports.

**Cost warning:** NAT Gateway is often a significant fixed cost. For a tiny early application, it may make the target budget impossible. Review current pricing and alternatives before building this pattern.

### Lean early-stage pattern
A public Fargate task with a restricted security group can reduce networking components, but task public IPs can change and deployments need a stable endpoint strategy. Do not treat a task IP as a permanent production hostname. Use an appropriate stable AWS endpoint, proxy, or load balancer when reliability requirements justify it.

Do not place Supabase database credentials in a public subnet or expose PostgreSQL directly to the internet without proper network restrictions and authentication.

## 14.2 IAM roles

Create separate least-privilege roles:

### ECS Task Execution Role
Permissions needed by ECS to:
- Pull the image from ECR.
- Send logs to CloudWatch.
- Retrieve configured runtime secrets if using a supported secret store.

### ECS Task Role
Permissions for the application:
- Access only the required S3 bucket and key prefixes.
- Access only explicitly required AWS services.
- No broad administrator policy.
- No ability to manage the ECS cluster unless a documented use case requires it.

### GitHub Actions deployment role
- [ ] Use GitHub OIDC federation where possible.
- [ ] Avoid long-lived AWS access keys in GitHub secrets.
- [ ] Restrict role trust to the specific repository and branch/environment.
- [ ] Grant only ECR push and required ECS deployment permissions.
- [ ] Keep production deployment approval rules where useful.

## 14.3 ECR

- [ ] Create one repository, e.g. `rafter-backend`.
- [ ] Enable image scanning if available and appropriate.
- [ ] Tag images with immutable Git commit SHA.
- [ ] Do not deploy `latest` as the only release identifier.
- [ ] Configure lifecycle policy to delete old unneeded images.
- [ ] Keep a few known-good release images for rollback.

## 14.4 ECS cluster and task definition

Create:
- ECS cluster, e.g. `rafter-prod`
- Fargate task definition, e.g. `rafter-api`
- ECS service, e.g. `rafter-api-service`

Task definition:
- [ ] CPU/memory chosen based on valid Fargate combinations and measured needs.
- [ ] Container image points to ECR.
- [ ] Container port matches Node app.
- [ ] Logs use CloudWatch log driver.
- [ ] Runtime environment variables are defined.
- [ ] Sensitive values use a secret injection method, not plaintext checked into source.
- [ ] Task role and execution role are distinct.
- [ ] Health check configured.
- [ ] Graceful shutdown supported.
- [ ] One desired task initially if acceptable for availability and load.

## 14.5 ALB (when used)

- [ ] Create ALB in public subnets.
- [ ] Create target group for ECS tasks.
- [ ] Set target type to IP for Fargate.
- [ ] Configure health check path such as `/health` or `/ready`.
- [ ] Listener on HTTPS.
- [ ] Attach valid certificate through ACM.
- [ ] Redirect HTTP to HTTPS if HTTP listener is enabled.
- [ ] Restrict ECS task security group to ALB security group.
- [ ] Verify health checks and deployment behavior.
- [ ] Monitor ALB fixed and usage costs.

## 14.6 AWS Secrets Manager / SSM

- [ ] Choose a secret storage approach.
- [ ] Store database URL, Supabase server credentials, JWT verification settings, and S3-related secrets only where required.
- [ ] Prefer IAM roles and short-lived credentials for AWS access.
- [ ] Restrict secret access to the ECS task role.
- [ ] Rotate credentials when compromised and on a sensible schedule.
- [ ] Avoid logging secrets during startup.

Secrets Manager has a recurring cost. Parameter Store has different pricing/feature tiers. Verify current pricing and select based on required security and operational needs.

**Phase 14 completion:** AWS roles are least-privilege, image is in ECR, ECS task starts, health check passes, networking is documented, and no secrets are exposed.

---

# Phase 15 — CI/CD and deployment

## 15.1 Deployment pipeline

Suggested flow:

```text
Push / Pull Request
    |
    v
GitHub Actions
    - npm ci
    - lint
    - typecheck
    - tests
    - build
    - Docker build
    |
    v
On main / approved release
    - Authenticate to AWS with OIDC
    - Login to ECR
    - Build and tag image with commit SHA
    - Push image to ECR
    - Render/update ECS task definition
    - Deploy ECS service
    - Wait for service stability
    - Run smoke tests
    |
    v
Production API
```

## 15.2 Deployment checklist

- [ ] GitHub repository has branch protection.
- [ ] Pull requests run CI.
- [ ] Production deploy only from trusted branch or approved environment.
- [ ] AWS authentication uses OIDC if available.
- [ ] Image uses commit SHA tag.
- [ ] Task definition revision is recorded.
- [ ] Deployment waits for ECS stability.
- [ ] Smoke test `/health` and a safe API endpoint.
- [ ] Failure is visible in GitHub Actions and CloudWatch.
- [ ] Rollback instructions are documented.
- [ ] Database migrations are backward-compatible with rolling deployment.

## 15.3 Database migration deployment

Safe deployment sequence:
1. Back up or confirm recovery plan.
2. Apply additive migration (new nullable column/table/index).
3. Deploy code compatible with old and new schema.
4. Backfill if required.
5. Switch application behavior.
6. Remove old schema only in a later release.

Do not deploy a breaking database migration and incompatible app code at the same time without a tested rollback strategy.

**Phase 15 completion:** A code change can pass CI, create a versioned image, deploy to ECS, verify health, and roll back.

---

# Phase 16 — Observability, backups, and operations

## 16.1 Logs

- [ ] Structured JSON logs.
- [ ] Include request ID, route, status, latency, and safe user identifier where appropriate.
- [ ] Redact Authorization, cookies, passwords, OTPs, secrets, and signed URLs.
- [ ] Avoid logging full request bodies by default.
- [ ] Set CloudWatch retention.
- [ ] Create log queries for 5xx errors and slow endpoints.

## 16.2 Metrics and alarms

Monitor:
- ECS CPU utilization
- ECS memory utilization
- Task count and task restarts
- HTTP 5xx rate
- API latency
- Supabase database connection failures
- S3 errors
- Rate-limit events
- Deployment failures
- AWS billing / budget usage

Create alerts for:
- [ ] Service has no healthy task.
- [ ] Repeated task restarts.
- [ ] Sustained high CPU or memory.
- [ ] Sudden 5xx increase.
- [ ] Database connectivity issue.
- [ ] Budget threshold exceeded.

## 16.3 Backups and recovery

- [ ] Review Supabase backup and recovery capabilities for your plan.
- [ ] Understand point-in-time recovery availability and cost.
- [ ] Export or backup critical data on a schedule appropriate to the risk.
- [ ] Keep schema migrations in Git.
- [ ] Document how to restore to a test environment.
- [ ] Test restore; a backup that has never been restored is unverified.
- [ ] Define acceptable data loss window (RPO) and recovery time (RTO).

## 16.4 Operational runbooks

Write runbooks for:
- [ ] Backend unavailable
- [ ] ECS task failing health check
- [ ] Supabase connection issue
- [ ] Deployment rollback
- [ ] Secret rotation
- [ ] S3 upload failure
- [ ] Account abuse / spam wave
- [ ] Suspected data exposure
- [ ] User data deletion request

**Phase 16 completion:** You can detect an outage, identify the cause from logs, roll back, and recover data.

---

# Phase 17 — Production launch checklist

## Infrastructure
- [ ] Production endpoint is stable.
- [ ] HTTPS is enabled.
- [ ] DNS points to the correct endpoint.
- [ ] Security groups are restrictive.
- [ ] IAM roles are least-privilege.
- [ ] AWS budget alerts are enabled.
- [ ] CloudWatch log retention is set.
- [ ] Supabase project is configured for production.
- [ ] Secrets are stored safely.
- [ ] No test or debug routes are exposed.
- [ ] No unused costly AWS resources remain.

## Application
- [ ] Auth token verification works.
- [ ] Authorization checks are tested.
- [ ] Input validation is applied.
- [ ] Error responses are consistent.
- [ ] Rate limits are enabled.
- [ ] Database constraints and indexes exist.
- [ ] Pagination is implemented.
- [ ] File upload rules are enforced.
- [ ] CORS is restricted.
- [ ] Health/readiness checks work.
- [ ] Graceful shutdown works.
- [ ] Critical API tests pass.

## Product and operations
- [ ] User deletion/privacy behavior is documented.
- [ ] Abuse/reporting path exists.
- [ ] Admin actions are protected.
- [ ] Backups and restore procedure are tested.
- [ ] Logs redact secrets.
- [ ] Rollback process is documented.
- [ ] Support contact/process exists.
- [ ] Terms/privacy policy reviewed before public launch.
- [ ] Smoke test after deployment passes.

## Launch sequence
1. Deploy backend to staging/test environment.
2. Run automated tests.
3. Run manual API smoke tests.
4. Verify database migration and rollback plan.
5. Deploy production image.
6. Verify ECS task health.
7. Verify frontend can call API.
8. Verify auth, profile, post, and upload flows.
9. Watch CloudWatch and billing.
10. Invite a small test group.
11. Fix issues before wider release.

**Phase 17 completion:** Production release is secure, observable, recoverable, and verified end-to-end.

---

# Phase 18 — Post-launch roadmap and scaling

Scale based on evidence, not assumptions.

## 0–100 users
- [ ] One Node API service.
- [ ] One task to start, with a clear availability trade-off.
- [ ] Supabase Free or suitable plan.
- [ ] S3 for files as needed.
- [ ] CloudWatch logs and alerts.
- [ ] Basic rate limiting.
- [ ] Cursor pagination.
- [ ] No Kubernetes.
- [ ] No dedicated Redis unless measured need exists.

## 100–1,000 users
- [ ] Review Supabase limits, database performance, and connection pooling.
- [ ] Measure API latency and DB query time.
- [ ] Consider one or more ECS tasks depending on availability and traffic.
- [ ] Add ALB if stable routing and multi-task operation require it.
- [ ] Add shared rate limiting if multiple tasks are used.
- [ ] Consider Redis only for a clear cache/session/presence use case.
- [ ] Add SQS for slow/retryable jobs.
- [ ] Add background worker service if email, notifications, or processing becomes heavy.
- [ ] Add search optimization and indexes based on query metrics.
- [ ] Add automated load tests.

## 1,000–10,000 users
- [ ] Separate API and background worker scaling if necessary.
- [ ] Use shared realtime adapter or managed realtime service.
- [ ] Add queue-based processing.
- [ ] Review DB connection pool limits.
- [ ] Use cache for measured hot reads.
- [ ] Consider CDN for public media.
- [ ] Add better search system only when PostgreSQL search is insufficient.
- [ ] Review backups, retention, and incident response.
- [ ] Test multi-task deployment and rolling updates.

## Larger scale
Potential later services:
- SQS for asynchronous jobs
- ElastiCache Redis for shared cache, rate limiting, or realtime adapter
- CloudFront for media delivery
- Dedicated search service
- Separate worker deployments
- More sophisticated metrics/tracing
- Multi-AZ and disaster recovery improvements

Do not split into microservices just because user counts grow. Split when a domain needs independent deployment, scaling, ownership, or reliability boundaries.

---

# Suggested repository structure

```text
rafter-backend/
├── src/
│   ├── app.ts
│   ├── server.ts
│   ├── config/
│   │   ├── env.ts
│   │   └── logger.ts
│   ├── middleware/
│   │   ├── auth.middleware.ts
│   │   ├── error.middleware.ts
│   │   ├── request-id.middleware.ts
│   │   ├── rate-limit.middleware.ts
│   │   └── validate.middleware.ts
│   ├── modules/
│   │   ├── profiles/
│   │   │   ├── profiles.routes.ts
│   │   │   ├── profiles.controller.ts
│   │   │   ├── profiles.service.ts
│   │   │   ├── profiles.repository.ts
│   │   │   └── profiles.schemas.ts
│   │   ├── posts/
│   │   ├── connections/
│   │   ├── comments/
│   │   ├── reactions/
│   │   ├── companies/
│   │   ├── jobs/
│   │   ├── applications/
│   │   ├── notifications/
│   │   ├── uploads/
│   │   └── messaging/
│   ├── integrations/
│   │   ├── supabase/
│   │   ├── s3/
│   │   └── email/
│   ├── routes/
│   │   ├── index.ts
│   │   └── health.routes.ts
│   ├── utils/
│   │   ├── errors.ts
│   │   ├── pagination.ts
│   │   └── async-handler.ts
│   └── types/
│       └── express.d.ts
├── prisma/ or db/
│   ├── schema.prisma (if Prisma)
│   └── migrations/
├── tests/
│   ├── unit/
│   ├── integration/
│   └── security/
├── docs/
│   ├── api.md
│   ├── architecture.md
│   ├── deployment.md
│   ├── runbooks.md
│   └── data-model.md
├── .github/
│   └── workflows/
│       └── deploy.yml
├── Dockerfile
├── .dockerignore
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── tsconfig.json
└── README.md
```

Module flow:

```text
Route -> Middleware -> Controller -> Service -> Repository -> Database/Provider
```

- **Route:** endpoint definition and middleware.
- **Controller:** HTTP input/output handling.
- **Service:** business rules and authorization.
- **Repository:** database queries.
- **Integration:** Supabase, S3, email, and other external systems.

Keep controllers thin. Avoid putting all logic in route files or one giant service.

---

# Environment variables

Example `.env.example` (placeholders only; never commit real values):

```env
NODE_ENV=development
PORT=3000
API_BASE_PATH=/api/v1

FRONTEND_ORIGIN=http://localhost:3000

SUPABASE_URL=https://your-project.supabase.co
SUPABASE_JWKS_URL=https://your-project.supabase.co/auth/v1/.well-known/jwks.json
SUPABASE_ANON_KEY=placeholder
SUPABASE_SERVICE_ROLE_KEY=placeholder
DATABASE_URL=postgresql://placeholder

AWS_REGION=ap-south-1
S3_BUCKET_NAME=rafter-media
S3_UPLOAD_URL_TTL_SECONDS=300

LOG_LEVEL=debug
```

Notes:
- Only include keys actually used by your chosen implementation.
- If using asymmetric Supabase JWT signing, verify tokens using the current supported JWKS method and cache keys appropriately. If using a different signing configuration, follow Supabase's current verification guidance.
- `SUPABASE_SERVICE_ROLE_KEY` is highly privileged and must remain backend-only; do not expose it to Vercel browser bundles.
- Prefer ECS secret injection from a managed secret store for production values.
- AWS SDK should use the ECS task role; do not store static AWS access keys in application environment variables.
- Never commit `.env`.
- Validate required environment values at startup and fail fast if invalid.

---

# API conventions and endpoint inventory

## System
```text
GET  /health
GET  /ready
GET  /api/v1
```

## Profile
```text
GET   /api/v1/me
PATCH /api/v1/me
GET   /api/v1/profiles/:username
GET   /api/v1/profiles/:username/posts
PATCH /api/v1/me/settings
```

## Posts
```text
POST   /api/v1/posts
GET    /api/v1/posts/:postId
PATCH  /api/v1/posts/:postId
DELETE /api/v1/posts/:postId
GET    /api/v1/feed
```

## Comments and reactions
```text
POST   /api/v1/posts/:postId/comments
GET    /api/v1/posts/:postId/comments
PATCH  /api/v1/comments/:commentId
DELETE /api/v1/comments/:commentId
PUT    /api/v1/posts/:postId/reaction
DELETE /api/v1/posts/:postId/reaction
```

## Connections
```text
POST   /api/v1/connections/requests
GET    /api/v1/connections/requests/incoming
GET    /api/v1/connections/requests/outgoing
POST   /api/v1/connections/requests/:requestId/accept
POST   /api/v1/connections/requests/:requestId/reject
DELETE /api/v1/connections/:userId
GET    /api/v1/connections
```

## Companies and jobs
```text
POST  /api/v1/companies
GET   /api/v1/companies/:companyId
PATCH /api/v1/companies/:companyId
POST  /api/v1/jobs
GET   /api/v1/jobs
GET   /api/v1/jobs/:jobId
PATCH /api/v1/jobs/:jobId
POST  /api/v1/jobs/:jobId/publish
POST  /api/v1/jobs/:jobId/close
POST  /api/v1/jobs/:jobId/applications
GET   /api/v1/me/applications
GET   /api/v1/jobs/:jobId/applications
PATCH /api/v1/applications/:applicationId/status
```

## Notifications
```text
GET   /api/v1/notifications
PATCH /api/v1/notifications/:notificationId/read
POST  /api/v1/notifications/read-all
```

## Uploads
```text
POST   /api/v1/uploads/presign
POST   /api/v1/uploads/complete
DELETE /api/v1/uploads/:uploadId
```

## Messaging (later)
```text
POST /api/v1/conversations
GET  /api/v1/conversations
GET  /api/v1/conversations/:conversationId/messages
POST /api/v1/conversations/:conversationId/messages
PATCH /api/v1/messages/:messageId
DELETE /api/v1/messages/:messageId
```

---

# Definition of done

A feature is not complete merely because the endpoint returns a successful response.

For every feature:
- [ ] Requirements and access rules are documented.
- [ ] Database migration exists and is reviewed.
- [ ] Request and response schemas are defined.
- [ ] Input validation is implemented.
- [ ] Authentication and authorization are enforced.
- [ ] Business logic is in the service layer.
- [ ] Database constraints and transactions are used where necessary.
- [ ] Pagination is implemented for list endpoints.
- [ ] Error handling is consistent.
- [ ] Logs are useful and redact sensitive data.
- [ ] Unit tests exist.
- [ ] Integration tests exist for critical flows.
- [ ] Security tests cover ownership and unauthorized access.
- [ ] API documentation is updated.
- [ ] Frontend integration is tested.
- [ ] Docker build succeeds.
- [ ] CI passes.
- [ ] Deployment and rollback are documented.
- [ ] Monitoring and alerting are in place for production.
- [ ] Cost impact is reviewed for new AWS services.

---

# Recommended build order

1. **Phase 0:** Decide MVP, architecture, account security, budget.
2. **Phase 1:** TypeScript Express foundation, config, health, logging, errors.
3. **Phase 2:** Supabase schema, migrations, constraints, indexes.
4. **Phase 3:** Auth middleware, profile APIs, authorization tests.
5. **Phase 4:** API standards, validation, pagination, error catalog.
6. **Phase 5:** Posts, feed, comments, reactions.
7. **Phase 6:** Connections and relationship state machine.
8. **Phase 7:** Companies, jobs, and applications.
9. **Phase 8:** Notifications and email.
10. **Phase 10:** S3 upload flow (can be built alongside post/profile media).
11. **Phase 11:** Security and abuse controls; keep these continuous, not postponed until the end.
12. **Phase 12:** Automated tests and CI quality gates; build continuously.
13. **Phase 13:** Docker and local production-like testing.
14. **Phase 14:** AWS networking, IAM, ECR, ECS/Fargate.
15. **Phase 15:** CI/CD deployment and rollback.
16. **Phase 16:** Logs, alarms, backups, and runbooks.
17. **Phase 17:** Production launch verification.
18. **Phase 9:** Build full messaging/realtime after core platform and deployment are stable.
19. **Phase 18:** Scale only when metrics and product requirements justify it.

Security, tests, documentation, and cost checks should happen in every phase, not only in their dedicated phases.

## Final principle

Build Rafter as a **modular monolith first**: one well-structured Node.js API, one PostgreSQL database, and a small number of managed infrastructure services. Keep clear module boundaries so that messaging, search, background processing, or other high-load domains can be separated later if real traffic and operational needs justify it.

This handbook is a build plan, not a substitute for checking current AWS/Supabase pricing, service limits, and security documentation before production deployment.
