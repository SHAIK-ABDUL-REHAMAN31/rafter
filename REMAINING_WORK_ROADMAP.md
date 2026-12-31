# RAFTER — Complete Remaining Work & Implementation Blueprint

> **Last Audited:** January 1, 2027 *(Code-level MVP items complete — only manual console/security/domain items & post-MVP Marketplace/E2E remain)*  
> **Live Frontend (Vercel):** `https://rafter-xi.vercel.app`  
> **Live Backend (AWS ECS on EC2, Mumbai `ap-south-1`):** `http://13.235.134.114` *(proxied over HTTPS via Vercel `/api/v1/*`)*  
> **Database & Auth:** Supabase PostgreSQL (`eu-west-1` Session Pooler) + Supabase Auth  
> **Object Storage:** Amazon S3 `rafter-user-media-prod` (`ap-south-1`, private, SSE-S3)  
> **Design System Contract:** [`DESIGN.md`](./DESIGN.md) *(Sharp `0px` corners, Manrope `400`/`600`, exact RAFTER light + lime palette, zero AI slop)*

This document is the single source of truth for **every remaining feature, bug, wiring task, backend module, realtime system, S3 upload flow, UI/UX polish, animation, and DevOps step** required to take RAFTER from its current working deployment to a launch-ready social platform.

---

## 1. Current Project Snapshot (What Is DONE vs PENDING)

### ✅ Already Completed & Live
| Area | Status | Notes |
|---|---|---|
| **Git & CI/CD** | ✅ Live | GitHub repo `SHAIK-ABDUL-REHAMAN31/rafter` (`main`), keyless AWS OIDC (`rafter-github-deploy-role`), auto-deploy via `.github/workflows/backend-deploy.yml` |
| **AWS Infrastructure** | ✅ Live | `ap-south-1` Free-Plan safe: ECR (`rafter-backend`), ECS cluster (`rafter-prod`, Container Insights OFF), `t3.micro` (`i-01c1eabf569dd4377`, IMDSv2, 30 GB encrypted `gp3`, 1 GB swap, Nginx `:80→:4000`), SSM `/rafter/prod/DATABASE_URL`, CloudWatch Logs (7-day retention), AWS Budgets (`$100/mo` alerts), private S3 bucket (`rafter-user-media-prod`), SES email verified (`team.rafter@gmail.com`) |
| **Backend Core APIs (14 modules, 6 `.ts` files each)** | ✅ Live | `profiles`, `posts`, `reactions`, `comments`, `connections`, `companies`, `jobs`, `applications`, `notifications`, `messaging`, `uploads`, `events`, `courses`, `moderation` (all wired, tested: **8 test files / 30 tests passing**) |
| **Prisma Schema & Migrations** | ✅ Applied | 23 models migrated live: `Profile`, `UserSettings`, `Connection`, `Post`, `PostMedia`, `Comment`, `Reaction`, `Company`, `CompanyMember`, `Job`, `JobApplication`, `Notification`, `Block`, `Report`, `AuditEvent`, `Conversation`, `ConversationMember`, `Message`, `MessageAttachment`, `Upload`, `Event`, `EventRegistration`, `Course` |
| **Backend Security & Docs** | ✅ Done | Zod `.strict()`, HTML rejection, JWT JWKS verification, bidirectional blocks, owner-scoped S3 key checks, rate limiters (incl. per-conversation), `SECURITY.md`, `openapi.yaml`, `data-model.md`, `runbooks.md`, `launch-checklist.md` |
| **Supabase Auth (Frontend)** | ✅ Live | Split-screen `/signup` & `/signin`, Google OAuth (`prompt: "select_account"`), `/auth/callback`, `/auth/signout` (`scope: "global"`), `/onboarding`, route gating via `src/proxy.ts` |
| **Frontend Hosting (Vercel)** | ✅ Live | `frontendv1` deployed at `https://rafter-xi.vercel.app` with server-side `/api/v1/*` HTTPS rewrite proxy (`vercel.json` + `next.config.ts`) |
| **Sharp 3-Column Social UI** | 🟡 Local (uncommitted) | `DesktopTopBar`, `LeftSidebar`, `PostComposer`, `FeedPost` (smart edge-to-edge sharp images + hard text wrap + 4-line `... more`), `PostActions` (Like, Comment, Share, Save), non-scrollable `DiscoverySidebar` (People to follow, Communities, Upcoming events), sharp `0px` pass across 25 files — **not pushed to GitHub/Vercel yet** |

### ❌ Remaining / Pending (High-Level Summary)
| Area | Current State | Priority |
|---|---|---|
| **Commit & Push New UI** | ✅ Live (`3751433`, fast CI/CD `f64065d`, quiet Dependabot `f2f64fa`) | **Done** |
| **Unbuilt Dynamic & Settings Sub-Routes** | ✅ All 14 detail, profile, post, auth & settings routes built | **Done** |
| **Backend Roadmap Modules (`bookmarks`, `communities`, `projects`, `search`, `suggestions`, `polls`, signed S3 GET URLs)** | ✅ All implemented & tested (`38/38` tests passing) | **Done** |
| **S3 Multi-Image Upload, 1:1 Avatar Crop & Lightbox** | ✅ Implemented (`useS3Upload`, up to 4 images, progress bar, drag/drop/paste, resume upload) | **Done** |
| **Real Comment Section & Replies** | ✅ Implemented (`CommentSection` w/ 1-level replies, edit/delete, pagination) | **Done** |
| **Real-Time Chat, Typing, Presence & Notifications** | ✅ Implemented (`useRealtimeNotifications`, `useRealtimeConversation`, `useRealtimePresence`, SQL RLS applied) | **Done** |
| **Unified Search (`?q=` + `Ctrl+K` Quick Search)** | ✅ Implemented & debounced | **Done** |
| **Admin Moderation Console (`/admin`)** | ✅ Implemented (role-gated Reports Queue & Audit Log) | **Done** |
| **Auth/Onboarding Sharp `0px` UI & Error Boundaries** | ✅ Audited & clean (`0` banned classes) | **Done** |
| **Mock-Data Fallback Removal** | 🟡 Optional fallback remains for offline/unseeded tables until live seed data exists | **P2 — Low** |
| **Marketplace / Payments / Subscriptions / Reviews** | ⏳ Deferred post-MVP | **P3 — Post-MVP** |
| **Playwright E2E Tests** | ⏳ Optional automated browser suite | **P2 — Medium** |
| **Security & Custom Domain HTTPS** | Rotate previously shared DB/OAuth secrets, Root MFA, S3 cleanup cron, custom domain + Elastic IP + Certbot + SES prod + GitHub OAuth | **P1 — Pre-Launch (Manual)** |

---

## 2. P0 — Immediate Fixes & Broken Routes (Do First)

### 2.1 Commit & Push Current Local UI Redesign
21 modified files + `DESIGN.md` + `frontendv1/src/components/social/` are currently **uncommitted** on your machine, so `https://rafter-xi.vercel.app` is still showing the old UI.
- Verify `npx tsc --noEmit && npm run lint` in `frontendv1`.
- Commit and push to `main` (Vercel auto-deploys; AWS backend will NOT redeploy since `backend/**` is untouched).

### 2.2 Fix Every Broken / 404 Route Linked in the UI
Currently these links exist in `frontendv1/src/` but have **NO `page.tsx` file**:

| Broken Link | Where Linked | What to Build |
|---|---|---|
| `/jobs/[jobId]` | `jobs/page.tsx`, `profile/page.tsx`, `search/page.tsx` | Job detail view, company card, requirements, **Apply modal with S3 resume upload**, bookmark toggle, report fraudulent job |
| `/learn/[courseId]` | `learn/page.tsx`, `search/page.tsx` | Course overview, syllabus/curriculum, enroll/progress tracking, reviews |
| `/communities/[communityId]` | `communities/page.tsx`, `discovery-sidebar.tsx`, `search/page.tsx` | Community header, join/leave, member count, community-scoped composer & feed |
| `/events/[eventId]` | `events/page.tsx`, `discovery-sidebar.tsx`, `search/page.tsx` | Event detail, date/location, capacity bar, real RSVP/cancel button (`POST/DELETE /events/:id/registrations`), attendee count |
| `/marketplace/[listingId]` | `marketplace/page.tsx`, `search/page.tsx` | Listing detail, gallery, deliverables, seller card, save/contact seller |
| `/settings/profile` | `settings/page.tsx`, `profile/page.tsx` | Real form wired to `PATCH /api/v1/me` + avatar/cover S3 upload + live username availability check (`GET /profiles/check-username`) |
| `/settings/account` | `settings/page.tsx` | Email display, connected OAuth providers, **Account Deactivation** (`POST /api/v1/me/deactivate`) with confirmation |
| `/settings/security` | `settings/page.tsx` | Password reset trigger, profile visibility (`PUBLIC` / `CONNECTIONS` / `PRIVATE`), **Blocked users list & unblock** (`GET/DELETE /api/v1/blocks`) |
| `/settings/notifications` | `settings/page.tsx` | Toggles wired to `PATCH /api/v1/me/settings` (`emailNotifications`, `pushNotifications`) |
| `/settings/preferences` | `settings/page.tsx` | Language, compact density toggle, reduced-motion preference |
| `/reset-password` | `(auth)/reset-password/.gitkeep` exists | Supabase `updateUser({ password })` handler after email recovery link |
| `/verify-email` | `(auth)/verify-email/.gitkeep` exists | Confirmation screen & resend button for email/password signups |
| `/profile/[username]` | Missing public profile page | Public profile view wired to `GET /profiles/:username` + `GET /profiles/:username/posts` + Connect/Message/Block/Report actions |
| `/posts/[postId]` | Needed for Share links | Permalink page for shared posts (`GET /posts/:postId` + full comment thread) |

### 2.3 Fix `SearchPage` Ignoring URL Query (`?q=`)
- `desktop-top-bar.tsx` navigates to `/search?q=<term>`, **but `frontendv1/src/app/(platform)/search/page.tsx` never reads `useSearchParams()`**.
- **Fix:** Wrap `SearchContent` in `<Suspense>` (required by Next.js 16), read `searchParams.get("q")`, sync it to input state and URL, and trigger backend search.

### 2.4 Replace Hardcoded `RafterDemoProvider` Pattern
- **Current issue:** Every page reads from `useRafterDemo()`, which mixes mock data with a few silent `.catch(() => {})` calls (`rafter-demo-provider.tsx`).
- **Best Architecture:** Introduce **`@tanstack/react-query`** (lightweight caching, deduplication, pagination, optimistic mutations with real rollback on error, focus refetching) and split into domain hooks under `frontendv1/src/hooks/data/`:
  - `useMe()`, `useProfile(username)`, `useUpdateProfile()`
  - `useFeed()`, `useCreatePost()`, `useDeletePost()`, `useReactPost()`
  - `useComments(postId)`, `useCreateComment()`, `useEditComment()`, `useDeleteComment()`
  - `useConnections()`, `useConnectionRequests()`, `useSuggestedUsers()`
  - `useConversations()`, `useMessages(conversationId)`, `useSendMessage()`
  - `useNotifications()`, `useMarkNotificationRead()`
  - `useJobs(filters)`, `useJob(id)`, `useApplyJob()`, `useMyApplications()`
  - `useEvents(filters)`, `useRegisterEvent()`
  - `useCourses(filters)`
  - `useUpload()`
- Keep a small toast notification provider for real error/success feedback (never swallow API errors silently).

---

## 3. Complete Frontend ↔ Backend Wiring Audit

### 3.1 Expand `frontendv1/src/lib/api/rafter-api.ts`
These **live backend endpoints already exist** but are **not yet added** to `rafterApi`:

| Module | Missing Client Methods in `rafter-api.ts` |
|---|---|
| `profiles` | `updateSettings()`, `getPosts(username, params)` |
| `posts` | `update(postId, body)` |
| `reactions` | `list(postId)` |
| `comments` | `list(postId, params)`, `create(postId, body, parentCommentId?)`, `update(commentId, body)`, `delete(commentId)` |
| `connections` | `sendRequest(recipientId)`, `listIncoming()`, `listOutgoing()`, `accept(requestId)`, `reject(requestId)`, `disconnect(userId)`, `list()` |
| `companies` | `create()`, `get(idOrSlug)`, `update()`, `addMember()` |
| `jobs` | `create()`, `update()`, `publish()`, `close()`, `report()` + filter query params (`q`, `location`, `workplaceType`, `employmentType`, `companyId`) |
| `applications` | `apply(jobId, payload)`, `listMine()`, `listForJob(jobId)`, `updateStatus(appId, status)`, `getResumeUrl(appId)` |
| `messaging` | `createOrGetConversation(participantIds)`, `editMessage(id, body)`, `deleteMessage(id)` |
| `uploads` | `presign(purpose, fileName, mimeType, sizeBytes)`, `complete(uploadId)`, `getDownloadUrl(uploadId)`, `delete(uploadId)` |
| `events` | `create()`, `get(eventId)`, `update()`, `publish()` + `q` filter |
| `courses` | `create()`, `get(courseId)`, `update()`, `publish()` + `q`, `category`, `level` filters |
| `moderation` | `deactivateMe()`, `admin.listReports()`, `admin.updateReport()`, `admin.listAuditEvents()` |

### 3.2 Remove `mock-data/rafter-data.ts` Page by Page
Files currently importing mock data (14 files):
1. `providers/rafter-demo-provider.tsx` → Replace with React Query + auth session context
2. `components/social/feed-post.tsx` → Use real `PostDto` (incl. resolved media URLs, real comment count, real reaction state)
3. `components/social/post-composer.tsx` → Real S3 upload + real `POST /posts` (remove fake GIF picker or back with real curated assets)
4. `components/social/discovery-sidebar.tsx` → Real suggested users, real communities, real upcoming events (`GET /events?limit=2`)
5. `app/(platform)/connect/page.tsx` → Real connections + incoming/outgoing request tabs
6. `app/(platform)/jobs/page.tsx` → Real `GET /jobs` with server-side filters & cursor pagination
7. `app/(platform)/events/page.tsx` → Real `GET /events` + real RSVP
8. `app/(platform)/learn/page.tsx` → Real `GET /courses`
9. `app/(platform)/profile/page.tsx` → Real `GET /me`, real `GET /profiles/:username/posts`, real saved bookmarks
10. `app/(platform)/search/page.tsx` → Real unified `GET /search`
11. `app/(platform)/explore/page.tsx` → Real aggregated discovery feed
12. `app/(platform)/communities/page.tsx` → Needs new backend module (Section 4)
13. `app/(platform)/projects/page.tsx` → Needs new backend module (Section 4)
14. `app/(platform)/marketplace/page.tsx` → Needs new backend module (Section 4)

### 3.3 Onboarding Persistence
- `src/app/(auth)/onboarding/page.tsx` currently sets a cookie only.
- **Better way:** On finish/skip, persist user profile basics (`displayName`, `username`, `headline`, `location`, `skills`, interests) via `PATCH /api/v1/me` and set `user_metadata.onboarded = true` in Supabase Auth so onboarding state syncs across devices/browsers.

### 3.4 Username & Post Schema Alignment
- **Current mismatch:** `PostComposer` now sends caption-only (`body`). `mapPostDtoToDemo` currently splits line 1 into `title` and the rest into `body`, and `addPost` duplicates `title` + `body` (`${title}\n${body}`).
- **Fix:** Update `mapPostDtoToDemo` and `addPost` so caption-only posts send `body` cleanly with **no duplicate headline line**.

---

## 4. Missing Backend Modules & Database Additions

These folders exist as empty `.gitkeep` directories in `backend/src/modules/` and have **no Prisma models yet**:

### 4.1 Bookmarks / Saved Items (P1 — Quick Win)
- **Prisma Model:** `Bookmark(id, userId, entityType ['post'|'job'|'course'|'event'], entityId, createdAt)` with `UNIQUE(userId, entityType, entityId)` + index `(userId, createdAt DESC)`.
- **Endpoints:**
  - `GET /api/v1/bookmarks?entityType=&limit=&cursor=`
  - `PUT /api/v1/bookmarks` (`{ entityType, entityId }`)
  - `DELETE /api/v1/bookmarks/:entityType/:entityId`
- **Why:** Fixes saved jobs/posts/courses resetting on page refresh!

### 4.2 Communities Module (P1)
- **Prisma Models:**
  - `Community(id, name, slug UNIQUE, description, category, coverKey, avatarKey, createdBy, isPrivate, memberCount, createdAt)`
  - `CommunityMember(communityId, userId, role ['MEMBER'|'MODERATOR'|'ADMIN'], joinedAt)`
  - Optional nullable FK `Post.communityId` (additive migration — zero breaking change!)
- **Endpoints:**
  - `GET /api/v1/communities?q=&category=&limit=&cursor=`
  - `POST /api/v1/communities`
  - `GET /api/v1/communities/:idOrSlug`
  - `PATCH /api/v1/communities/:idOrSlug`
  - `POST /api/v1/communities/:idOrSlug/join`
  - `DELETE /api/v1/communities/:idOrSlug/leave`
  - `GET /api/v1/communities/:idOrSlug/posts`

### 4.3 Projects Collaboration Module (P2)
- **Prisma Models:**
  - `Project(id, ownerId, title, slug UNIQUE, description, status ['RECRUITING'|'ACTIVE'|'OPEN_SOURCE'|'COMPLETED'], repoUrl, demoUrl, skills String[], coverKey, createdAt, updatedAt)`
  - `ProjectMember(projectId, userId, role ['OWNER'|'MEMBER'|'PENDING'], joinedAt)`
- **Endpoints:** CRUD + `POST /projects/:id/request-join` + `PATCH /projects/:id/members/:userId` (approve/reject).

### 4.4 Polls Persistence (P2 — Feed Already Has Poll UI)
- **Prisma Models:**
  - `Poll(id, postId UNIQUE, endsAt)`
  - `PollOption(id, pollId, label, sortOrder)`
  - `PollVote(pollId, userId, optionId, createdAt)` with `UNIQUE(pollId, userId)`
- **Endpoints:** Attach optional `poll` in `POST /api/v1/posts`, add `PUT /api/v1/posts/:postId/poll/vote`, return aggregated vote counts + `viewerVoteOptionId` inside `PostDto`.

### 4.5 Discovery / People Suggestions Endpoint (P1)
- `GET /api/v1/profiles/suggestions?limit=5` — returns active, non-blocked, non-connected profiles (excluding self), ordered by shared mutual connections / recency.
- Powers the right column **"People to follow"** widget with real database users!

### 4.6 Unified Search Module (`backend/src/modules/search`) (P1)
- `GET /api/v1/search?q=<query>&type=all|people|posts|jobs|communities|events|courses&limit=20`
- Use PostgreSQL `pg_trgm` / `tsvector` GIN indexes (no expensive Algolia/OpenSearch needed at 0–10,000 users!).
- Enforce visibility and bidirectional blocks inside every search query.

### 4.7 Marketplace Module (P3 — Post-MVP)
- **Prisma Models:** `MarketplaceListing`, `ListingMedia`, `Review`, `Order`.
- Keep payments behind a separate provider adapter (`Razorpay` for India / `Stripe` global) — do not build until core social + careers flows have real active users.

### 4.8 Profiles Extended Fields (Additive Migration)
- Add `skills String[] @default([])` and `isVerified Boolean @default(false)` and `onboardedAt DateTime?` to `Profile`.
- Needed by `profile/page.tsx`, `onboarding`, verified badge in `FeedPost`, and skill-based job/people matching.

### 4.9 Email Lookup Fix for Amazon SES
- In `backend/src/integrations/email/email.service.ts`, `SesEmailDispatcher` skips sending if `message.toEmail` is missing.
- **Fix:** Look up the recipient email server-side via Supabase Admin API (`supabase.auth.admin.getUserById(recipientId)`) or a server-only encrypted/private `email` column synced by the `on_auth_user_created` trigger.
- Only set `SES_ENABLED=true` after verifying a real custom domain (SPF/DKIM/DMARC) and exiting SES sandbox.

---

## 5. Amazon S3 Media Uploads (Complete End-to-End Plan)

Backend endpoints (`/uploads/presign`, `/uploads/complete`, `/uploads/:id/download-url`, `/uploads/:id`) and private S3 bucket (`rafter-user-media-prod`) are **already built and live**. Only the **frontend upload pipeline** and **serving/display strategy** remain.

### 5.1 End-to-End Flow
```text
1. User selects image/file in PostComposer / Profile / Resume modal
2. Frontend validates MIME type + byte size client-side BEFORE calling backend
3. POST /api/v1/uploads/presign { purpose, fileName, mimeType, sizeBytes }
   → returns { uploadId, s3Key, uploadUrl, expiresInSeconds, requiredHeaders }
4. Direct browser PUT to `uploadUrl` with exact `Content-Type` header + XHR/progress bar
5. POST /api/v1/uploads/complete { uploadId }
   → backend runs S3 HeadObject check (size + MIME match) & marks COMPLETED
6. Attach `s3Key` to POST /posts (`media`), PATCH /me (`avatarKey`/`coverKey`),
   POST /jobs/:id/applications (`resumeKey`), or POST /conversations/:id/messages (`attachments`)
```

### 5.2 Critical Missing Piece: Reading/Displaying Uploaded Images!
- **Current gap:** `PostDto.media[].s3Key` and `ProfileDto.avatarKey` return raw **private S3 object keys** (e.g. `uploads/post_media/<uid>/<uuid>.jpg`), NOT viewable URLs!
- **Best Solution (Two Stages):**
  - **Stage 1 (0–1,000 users, `$0` extra cost):** Add a cached short-lived presigned **GET** URL resolver inside the backend serializer (`s3Client.createPresignedDownloadUrl(key, 3600)`) so `PostDto.media[]` includes `url`, and `ProfileDto` includes `avatarUrl` / `coverUrl`. Keep `s3Key` as the stored value in PostgreSQL (never store signed URLs in DB!).
  - **Stage 2 (1,000+ users, fast global CDN):** Add **Amazon CloudFront** with Origin Access Control (OAC) in front of public-readable prefixes (`uploads/post_media/*`, `uploads/avatar/*`, `uploads/cover/*`). Keep **`uploads/resume/*`** and **`uploads/message_attachment/*`** strictly private via short-lived backend presigned GET URLs (`300s`).

### 5.3 Client-Side Upload UX Best Practices
- Build a reusable hook `frontendv1/src/hooks/data/use-s3-upload.ts` supporting:
  - **Multi-image upload** (up to 4 images per post — matches `MAX_MEDIA_ATTACHMENTS = 4` in `posts.schemas.ts`).
  - **Client-side compression / resize** before upload (e.g. cap max edge to `1600px`, convert large PNG/JPEG photos to WebP/JPEG at 82% quality via Canvas — cuts S3 storage & mobile bandwidth by 60–80%).
  - **Upload progress bar** (flat `#B7F34A` line, sharp `0px` edges, `tabular-nums` percentage).
  - **Cancel & retry** button if network drops.
  - **Aspect-ratio metadata** (`width`, `height` optional columns on `post_media`) so the feed reserves exact image height before load (**zero CLS / layout shift!**).
  - Keep `EdgePostImage` portrait handling: `9:16` / taller than `4:5` scales down cleanly inside a flat `#F7F8F7` backdrop with **zero border radius**.
- **S3 CORS Double-Check:** Confirm `https://rafter-xi.vercel.app` and `http://localhost:3000` are saved in AWS Console → S3 → `rafter-user-media-prod` → CORS (exact match with `infrastructure/s3/cors.json`), and include `PUT`, `GET`, `HEAD`, `Content-Type`.
- **Abandoned Upload Cleanup:** Schedule `npm run uploads:cleanup` daily on the EC2 host (crontab or systemd timer) to delete abandoned `PENDING` objects older than 60 minutes.

### 5.4 Extra Upload Features to Add
- **Drag-and-drop & paste-image (`Ctrl+V`)** directly into `PostComposer`.
- **Avatar cropper** (square 1:1 preview before upload on `/settings/profile`).
- **Resume PDF/DOCX uploader** on `/jobs/[jobId]` apply modal.
- **Lightbox / fullscreen image viewer** (press `Esc` or click backdrop to close; arrow keys for multi-image posts).

---

## 6. Real Comment Section & Engagement System

Backend is **100% ready** (`comments` and `reactions` modules fully implemented & tested).

### 6.1 What to Build on Frontend
- Create `frontendv1/src/components/social/comment-section.tsx`:
  - **Lazy-load comments** only when the user clicks the Comment icon (or opens `/posts/[postId]`) — keeps initial feed fast.
  - **Cursor pagination** (`Load more comments`, default `limit=20`).
  - **1-level nested replies** (backend supports `parentCommentId`): show `"Reply"` under top-level comments with clean left hairline indentation (zero nested rounded boxes).
  - **Edit & Delete own comment** (`PATCH /comments/:id`, `DELETE /comments/:id`) with inline edit input and crisp confirmation.
  - **Optimistic submit** with rollback + error toast on failure, immediately incrementing the post's `comments` counter.
  - **Empty state** (*"No comments yet. Start the thread."*) and flat `#EEF1EF` loading skeleton rows.
  - **Hard word-wrap** (`break-words [overflow-wrap:anywhere]`) matching `FeedPost` so long unbroken comments never overflow.
- **Post Actions (Keep Strictly 4 per design):**
  - **Like:** wired to `PUT /posts/:id/reaction` (`{ reactionType: "LIKE" }`) & `DELETE /posts/:id/reaction` with optimistic counter update & rollback.
  - **Comment:** opens/toggles `CommentSection`.
  - **Share:** copies `/posts/[postId]` permalink (`navigator.clipboard.writeText`) + supports native mobile `navigator.share()` when available + subtle `"Copied"` state.
  - **Save:** wired to new `bookmarks` API (Section 4.1) so saved posts persist across refreshes.
- **Post Owner Controls (Future-clean):** On `/posts/[postId]` or user's own profile, allow deleting own post (`DELETE /posts/:id`) with confirmation dialog (keep home feed header minimal without `...` dots as requested).

---

## 7. Real-Time Chat Messages, Connections & Notifications

### 7.1 Best Architecture Decision (Free Plan & Zero Extra AWS Cost)

| Option | Extra Cost | Multi-Task Scaling | Verdict |
|---|---|---|---|
| **Socket.IO on `t3.micro` EC2** | `$0` now, **RAM risk** on 1 GB host; breaks on 2+ ECS tasks without Redis adapter (`$15+/mo`) | Hard | ❌ Avoid for now |
| **AWS API Gateway WebSockets** | Per-message billing + extra Lambda complexity | Good | ❌ Overkill now |
| **Supabase Realtime (Recommended ✅)** | **`$0` on Free Plan** (already connected & authenticated!) | Built-in globally | ✅ **BEST CHOICE** |

### 7.2 Hybrid Architecture (Best Practice)
- **Writes** go through **Express API** (enforces Zod validation, rate limits, bidirectional blocks, `clientMessageId` idempotency, notification creation, S3 attachment ownership checks).
- **Real-time delivery** flows through **Supabase Realtime** subscribed using the authenticated browser Supabase client:
  1. **Direct Chat (`postgres_changes` on `messages`):**
     - Enable Realtime on `public.messages`, `public.notifications`, `public.connections` in Supabase Dashboard → Database → Publications (`supabase_realtime`).
     - Add tight **RLS SELECT policies** so a user **only** receives events for:
       - `messages` where `conversation_id IN (SELECT conversation_id FROM conversation_members WHERE user_id = auth.uid())`
       - `notifications` where `recipient_id = auth.uid()`
       - `connections` where `requester_id = auth.uid() OR recipient_id = auth.uid()`
  2. **Typing Indicators & Online Presence (Supabase Realtime Broadcast + Presence):**
     - Use ephemeral `channel.track({ userId, onlineAt })` for online green dots in `/messages` — zero DB writes!
     - Use `channel.send({ type: "broadcast", event: "typing", payload: { userId, isTyping } })` throttled to every 2 seconds (auto-clear after 3s idle).
  3. **Idempotency & Offline Recovery:**
     - Generate `clientMessageId = crypto.randomUUID()` on send; deduplicate incoming Realtime row against optimistic message.
     - On window focus / reconnect (`visibilitychange` / `online`), fetch missed messages after the last seen timestamp using `GET /conversations/:id/messages?limit=30`.
  4. **Unread Badges & Read Receipts:**
     - On opening a conversation, call `POST /conversations/:id/read` with latest timestamp.
     - Sync global unread counts in `DesktopTopBar` & `MobileBottomNavigation` in real time from the `notifications` and `messages` channel subscriptions.

### 7.3 Real-Time Connections Flow (`/connect` + Right Column)
- **States:** `NONE` → `OUTGOING_PENDING` (`Pending`) / `INCOMING_PENDING` (`Accept` / `Ignore`) → `CONNECTED` (`Connected` / `Message`).
- **Real-time events:** When User B accepts User A's request:
  - User A immediately receives `connections` UPDATE + `notifications` INSERT (`CONNECTION_ACCEPTED`) without refreshing.
  - Both see `"Message"` button, which calls `POST /conversations` with `{ participantIds: [peerId] }` and navigates directly to `/messages?c=<conversationId>`.
- **Tabs on `/connect`:** `Discover` (suggestions) · `Requests` (incoming + outgoing with badge count) · `Connections` (accepted peers + Disconnect).

### 7.4 Real-Time Messaging UI Upgrades (`/messages`)
- Support `?c=<conversationId>` deep linking (from Connect, Profile, or Notification).
- **New Chat modal** (pick from accepted connections).
- **Message editing & soft-delete** for own messages (`PATCH/DELETE /messages/:id`).
- **File / image attachments** using `useS3Upload("MESSAGE_ATTACHMENT")`.
- **Day separators** (`Today`, `Yesterday`, `Dec 29`), scroll-to-bottom pill when scrolled up, cursor pagination (`Load older messages`) at top of thread.
- **Mobile split behavior:** On `< md`, show inbox list first; tapping a thread slides into full-screen chat with a clean Back button.
- **Blocked user handling:** If blocked, hide send input with a clear neutral notice.

---

## 8. Search System Upgrade

### Phase A — Backend (`backend/src/modules/search`)
- Add GIN indexes via additive Prisma SQL migration (enable `pg_trgm` extension on Supabase PostgreSQL):
  - `profiles(username, display_name, headline)`
  - `posts(body)`
  - `jobs(title, description, location)`
  - `events(title, description, location)`
  - `courses(title, description, category)`
- Endpoint: `GET /api/v1/search?q=&type=all|people|posts|jobs|events|courses&limit=20`
- Apply `optionalAuth`, rate limit, block exclusions, and visibility rules (`PUBLIC` or `CONNECTIONS`).

### Phase B — Frontend UX
- **Debounced live search** (`250ms` debounce) + `AbortController` to cancel stale requests.
- **URL sync** via `useSearchParams` (`/search?q=react&type=jobs`) so searches are bookmarkable/shareable.
- **Type filter tabs** (`All`, `People`, `Posts`, `Jobs`, `Events`, `Courses`) in sharp `0px` style.
- **Recent searches** stored in `localStorage` (clearable).
- **Quick Search dropdown (`Ctrl+K` / `Cmd+K`)** from `DesktopTopBar` with keyboard arrow navigation (`↑` `↓` `Enter` `Esc`).
- **Empty & zero-result states** with helpful fallback suggestions.

---

## 9. UI & UX Polish Audit (Strict `DESIGN.md` Compliance)

### 9.1 Remaining Pages That Need the Sharp `0px` Anti-Slop Pass
Earlier we updated all 25 shell/feed/`(platform)`/`(settings)` pages. These remaining files were **NOT** yet audited for rounded corners, glows, gradients, and opacity hacks:
- `frontendv1/src/components/layouts/auth-shell.tsx`
- `frontendv1/src/components/layouts/auth-split-shell.tsx`
- `frontendv1/src/features/authentication/components/*.tsx` (`create-account-form.tsx`, `sign-in-form.tsx`, `forgot-password-form.tsx`)
- `frontendv1/src/features/onboarding/components/onboarding-screens.tsx`
- `frontendv1/src/app/error.tsx`, `global-error.tsx`, `loading.tsx`, `not-found.tsx`

### 9.2 UX Quality Essentials to Build
- **Global Toast System** (`src/components/ui/toast.tsx`): sharp `0px`, bottom-left desktop / top mobile, solid `#171A18` (neutral), `#F0FBD9` + `#279A54` border (success), `#FFEFE8` + `#D95757` border (error), auto-dismiss 3.5s.
- **Flat Skeleton Loaders** (`src/components/ui/skeleton.tsx`): flat `#EEF1EF` blocks (no rainbow shimmer!) for Feed, Right Sidebar, Jobs, Events, Messages, Profile.
- **Reusable Confirmation Dialog** (`src/components/ui/confirm-dialog.tsx`): for delete post, delete comment, disconnect, block user, deactivate account, sign out.
- **Reusable Empty State & Error State** (`src/components/ui/state-panel.tsx`): crisp 1-line title + short reason + 1 clear action button (`Retry` / `Clear filters`).
- **Infinite Scroll / Load More** on `/home`, `/jobs`, `/notifications`, `/messages` using IntersectionObserver + opaque `page.nextCursor` button fallback.
- **Accessibility Pass:**
  - Focus trap + `Esc` to close on Compose modal, Lightbox, and Confirmation dialogs.
  - Visible `focus-visible:outline-2 outline-[#171A18]` everywhere.
  - Verify contrast ratios on `#747C76` metadata (darken to `#58605A` where needed for small `12px` text).
  - Add `<label htmlFor>` to every form input and `aria-live="polite"` on toast notifications.
- **Performance Pass:**
  - Optimize static illustrations with `next/image` and explicit dimensions where aspect ratio is known.
  - Lazy-load `CommentSection`, Lightbox, and Emoji/GIF pickers via `next/dynamic`.
  - Keep `DiscoverySidebar` non-scrollable (already done!) and verify layout at `1024px`, `1280px`, `1366px`, `1440px`, and `390px` mobile.

---

## 10. Motion & Micro-Interactions (Sharp, Fast, Anti-AI-Slop)

Follow `DESIGN.md` Section 7 strictly: **NO bouncy springs, NO floating idle blobs, NO `transition-all`, NO card levitation (`-translate-y`).**

| Interaction | Spec |
|---|---|
| **Left nav click & switch** | Active fill swap `#171A18` + subtle `scale-[0.98]` press (`100ms`), crisp `cubic-bezier(0.2, 0, 0, 1)` |
| **Buttons (`Post`, `Connect`, `Join`, `RSVP`)** | Fill color shift + `active:scale-[0.97]` (`100ms`); inline `"Saving…"` / `"Sending…"` pending state |
| **Like / Save toggle** | Instant optimistic color swap + single micro pop (`scale(1.12)` → `scale(1)` in `140ms`, **not** looping) |
| **Caption `... more` / `Show less`** | Clean immediate expand or subtle `180ms` opacity fade-in of remaining lines |
| **Comment drawer open** | Crisp `160ms` height/opacity reveal (avoid sluggish bounce) |
| **Modals / Dropdowns / Lightbox** | `150ms` `opacity 0→1` + `translateY(4px→0)`; backdrop fades flat `rgba(20,23,21,0.45)` |
| **Top bar dropdown & unread badges** | Instant count update with single crisp flash on new realtime item |
| **Mobile route transitions & back nav** | Native-feeling instant swap + sticky header/bottom bar |
| **Skeleton loading** | Subtle `1.6s` flat opacity pulse between `#EEF1EF` and `#E5E9E6` (honors `prefers-reduced-motion: reduce`) |
| **Reduced Motion** | Collapse all animations/transitions to `0ms` inside `@media (prefers-reduced-motion: reduce)` |

---

## 11. Admin & Moderation Portal (`admin/`)

`admin/` currently only contains empty scaffold folders. You have two clean choices:
- **Recommended (Faster, Free):** Add an **`/admin`** route group inside `frontendv1` gated strictly by `profile.role === "ADMIN" || "MODERATOR"` (reuses `BrandLogo`, `DESIGN.md`, auth session, and Vercel deployment — **$0 extra app to maintain**).
- **Later (Scale):** Move into the standalone `admin/` Next.js app once a dedicated trust & safety team grows.

**Admin Features to Wire to Existing Backend:**
- Reports Queue (`GET /api/v1/admin/reports?status=OPEN` + `PATCH /admin/reports/:id` → `REVIEWING` / `RESOLVED` / `DISMISSED`)
- Audit Log Viewer (`GET /api/v1/admin/audit-events` with actor/action filters)
- Content/Company Verification & Job/Event/Course Publish Manager

---

## 12. Security, DevOps, Testing & Launch Checklist

### 12.1 Security & Accounts (Pre-Launch Blockers)
- [ ] **Rotate previously shared credentials:** Supabase DB password (update `backend/.env` + SSM `/rafter/prod/DATABASE_URL` + redeploy ECS) and Google OAuth Client Secret (update Supabase Auth).
- [ ] **Enable AWS Root MFA** in IAM → Security credentials.
- [ ] **Clean up local temp AWS credentials** if still present: `Remove-Item "$HOME\.aws\credentials" -ErrorAction SilentlyContinue`.
- [ ] **Enable GitHub OAuth** in Supabase Auth (`github=False` right now — callback: `https://halxkvpskxhrmebzqdne.supabase.co/auth/v1/callback`).
- [ ] **Dependency Security Maintenance:**
  - Upgrade transitive `prisma` CLI advisories (`npm audit fix` in `backend`).
  - Plan a dedicated **Zod v4** upgrade PR (tracked in `backend/SECURITY.md`).
- [ ] **Promote your own account to `ADMIN`** in Supabase `public.profiles` (`role = 'ADMIN'`) so you can test moderation routes.

### 12.2 Custom Domain & Direct HTTPS (When You Buy a Domain)
- [ ] Allocate & attach an **Elastic IP** to EC2 host `i-01c1eabf569dd4377` (`ap-south-1a`) so the IP never changes on reboot/stop.
- [ ] Point DNS:
  - `@` / `www` → Vercel
  - `api` → EC2 Elastic IP
- [ ] Enable free Let's Encrypt TLS on EC2 Nginx using `infrastructure/nginx/rafter-api.conf` + Certbot.
- [ ] Switch Vercel env vars to direct HTTPS (`NEXT_PUBLIC_API_URL=https://api.<yourdomain>/api/v1`, remove `RAFTER_BACKEND_ORIGIN` rewrite).
- [ ] Update `FRONTEND_ORIGIN` in `infrastructure/ecs/task-definition.ec2.json` and `AllowedOrigins` in `infrastructure/s3/cors.json`.
- [ ] Update Supabase Auth `Site URL` + `Redirect URLs` to the custom domain.
- [ ] Configure **Amazon SES** domain verification (DKIM/SPF/DMARC), exit SES sandbox, set `SES_ENABLED=true`.

### 12.3 Operational Maintenance & Testing
- [ ] Schedule `npm run uploads:cleanup` daily on EC2 (or via cron container/EventBridge) to remove abandoned `PENDING` S3 uploads.
- [ ] Run **Backup & Restore verification** once on a staging DB (`pg_dump` / `pg_restore` steps in `backend/docs/data-model.md`).
- [ ] Save `infrastructure/s3/cors.json` inside AWS S3 Console if not saved yet.
- [ ] Add **Playwright E2E tests** (`tests/e2e/`) covering: signup/signin redirect, onboarding, create post + image upload, comment + like + save, connect request → accept → realtime message, job apply with resume, search `?q=`, block/report.
- [ ] Add **Frontend CI workflow** (`.github/workflows/frontend-ci.yml`) running `npm ci`, `tsc --noEmit`, `eslint`, and `next build` on PRs.
- [ ] Review Privacy Policy, Terms of Service, and **Indian DPDP** data-deletion compliance before public launch.
- [ ] Close unwanted major-version Dependabot PRs (`typescript 7`, `eslint 10`, `pino 10`, `zod 4`) until scheduled upgrade PRs.

---

## 13. Recommended Execution Order (6 Focused Sprints)

| Sprint | Goal | Key Deliverables |
|---|---|---|
| **Sprint 1 — Push UI & Fix 404s** | Zero dead links + live updated UI | Push pending UI commit, fix `search?q=`, build `/settings/*` (5 pages), `/profile/[username]`, `/posts/[postId]`, `/jobs/[jobId]`, `/events/[eventId]`, `/learn/[courseId]`, `/communities/[communityId]`, `/marketplace/[listingId]` |
| **Sprint 2 — Real Data & Comments** | Replace mock data on core flows | Add React Query + Toast + Skeletons, complete `rafter-api.ts`, wire `profiles`, `feed`, `posts`, `reactions`, `comments` (1-level replies + edit/delete), `bookmarks` backend module, `suggestions` endpoint |
| **Sprint 3 — S3 Uploads End-to-End** | Real images, avatars & resumes | Backend signed GET URL serializer, `useS3Upload` hook + compression + progress bar, multi-image composer, avatar/cover cropper, resume PDF uploader, image lightbox, EC2 cleanup cron |
| **Sprint 4 — Realtime Chat & Connections** | Live social interactivity | Enable Supabase Realtime publication + RLS SELECT policies, wire `/connect` lifecycle, wire `/messages` (live chat, typing, presence, attachments, edit/delete, unread badges, mobile slide view), live notifications |
| **Sprint 5 — Search, Communities & Projects** | Complete core ecosystem | `pg_trgm` search backend module + `Ctrl+K` quick search, `communities` & `projects` & `polls` backend modules + wire UI, auth/onboarding sharp `0px` pass, accessibility & motion polish |
| **Sprint 6 — Hardening, Domain & Launch** | Production ready | Admin moderation route, rotate credentials, GitHub OAuth, Playwright E2E + frontend CI, Elastic IP + domain + Certbot HTTPS + SES production, backup restore test, DPDP/legal sign-off |

---

## 14. Key Reference Files in This Repo
- Design Rules: [`DESIGN.md`](./DESIGN.md)
- Backend API Spec: [`backend/docs/openapi.yaml`](./backend/docs/openapi.yaml) · [`backend/docs/api.md`](./backend/docs/api.md)
- Database & Backups: [`backend/docs/data-model.md`](./backend/docs/data-model.md) · [`backend/prisma/schema.prisma`](./backend/prisma/schema.prisma)
- Deployment & Ops: [`backend/docs/deployment.md`](./backend/docs/deployment.md) · [`backend/docs/runbooks.md`](./backend/docs/runbooks.md) · [`backend/docs/launch-checklist.md`](./backend/docs/launch-checklist.md)
- Security: [`backend/SECURITY.md`](./backend/SECURITY.md)
- Scaling Plan: [`backend/docs/scaling-roadmap.md`](./backend/docs/scaling-roadmap.md)
- Frontend API Client: [`frontendv1/src/lib/api/rafter-api.ts`](./frontendv1/src/lib/api/rafter-api.ts) · [`frontendv1/src/lib/api/types.ts`](./frontendv1/src/lib/api/types.ts)
- AWS Templates: [`infrastructure/`](./infrastructure/) · [`.github/workflows/backend-deploy.yml`](./.github/workflows/backend-deploy.yml)
