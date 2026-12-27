# RAFTER Backend API v1 Reference (Phases 1–18)

See [openapi.yaml](./openapi.yaml) for the machine-readable OpenAPI 3.1 specification.

## Conventions
- **Base Prefix:** `/api/v1`
- **Auth Header:** `Authorization: Bearer <supabase-access-token>` (query-string tokens are rejected with `401`).
- **Correlation Header:** `X-Request-Id` returned on every response.
- **Cursor Pagination:** `?limit=20&cursor=<opaque-base64url>` (default `20`, max `50`), returning `{ "data": [], "page": { "nextCursor": null, "hasMore": false } }`.
- **Error Envelope:**
  ```json
  { "error": { "code": "VALIDATION_ERROR", "message": "...", "requestId": "..." } }
  ```

## System
- `GET /health` — Process liveness check (`200 { status: "ok" }`).
- `GET /ready` — Bounded DB readiness probe (`200` or `503`).
- `GET /api/v1` — API version info.

## Profiles (Phase 3)
- `GET /api/v1/me`
- `PATCH /api/v1/me`
- `PATCH /api/v1/me/settings`
- `GET /api/v1/profiles/check-username?username=<name>`
- `GET /api/v1/profiles/:username`
- `GET /api/v1/profiles/:username/posts`

## Posts, Feed, Reactions & Comments (Phase 5)
- `POST /api/v1/posts`
- `GET /api/v1/posts/:postId`
- `PATCH /api/v1/posts/:postId`
- `DELETE /api/v1/posts/:postId`
- `GET /api/v1/feed`
- `GET /api/v1/posts/:postId/reactions`
- `PUT /api/v1/posts/:postId/reaction`
- `DELETE /api/v1/posts/:postId/reaction`
- `GET /api/v1/posts/:postId/comments`
- `POST /api/v1/posts/:postId/comments`
- `PATCH /api/v1/comments/:commentId`
- `DELETE /api/v1/comments/:commentId`

## Connections (Phase 6)
- `POST /api/v1/connections/requests`
- `GET /api/v1/connections/requests/incoming`
- `GET /api/v1/connections/requests/outgoing`
- `POST /api/v1/connections/requests/:requestId/accept`
- `POST /api/v1/connections/requests/:requestId/reject`
- `DELETE /api/v1/connections/:userId`
- `GET /api/v1/connections`

## Companies, Jobs & Applications (Phase 7)
- `POST /api/v1/companies`
- `GET /api/v1/companies/:companyId`
- `PATCH /api/v1/companies/:companyId`
- `POST /api/v1/companies/:companyId/members`
- `POST /api/v1/jobs`
- `GET /api/v1/jobs`
- `GET /api/v1/jobs/:jobId`
- `PATCH /api/v1/jobs/:jobId`
- `POST /api/v1/jobs/:jobId/publish`
- `POST /api/v1/jobs/:jobId/close`
- `POST /api/v1/jobs/:jobId/report`
- `POST /api/v1/jobs/:jobId/applications`
- `GET /api/v1/me/applications`
- `GET /api/v1/jobs/:jobId/applications`
- `PATCH /api/v1/applications/:applicationId/status`
- `GET /api/v1/applications/:applicationId/resume`

## Notifications (Phase 8)
- `GET /api/v1/notifications`
- `PATCH /api/v1/notifications/:notificationId/read`
- `POST /api/v1/notifications/read-all`

## Messaging (Phase 9)
- `POST /api/v1/conversations`
- `GET /api/v1/conversations`
- `GET /api/v1/conversations/:conversationId/messages`
- `POST /api/v1/conversations/:conversationId/messages`
- `POST /api/v1/conversations/:conversationId/read`
- `PATCH /api/v1/messages/:messageId`
- `DELETE /api/v1/messages/:messageId`

## S3 File Uploads (Phase 10)
- `POST /api/v1/uploads/presign`
- `POST /api/v1/uploads/complete`
- `GET /api/v1/uploads/:uploadId/download-url`
- `DELETE /api/v1/uploads/:uploadId`

## Events & Courses (AWS Handbook Section 6)
- `POST /api/v1/events`
- `GET /api/v1/events`
- `GET /api/v1/events/:eventId`
- `PATCH /api/v1/events/:eventId`
- `POST /api/v1/events/:eventId/publish`
- `POST /api/v1/events/:eventId/registrations`
- `DELETE /api/v1/events/:eventId/registrations`
- `POST /api/v1/courses`
- `GET /api/v1/courses`
- `GET /api/v1/courses/:courseId`
- `PATCH /api/v1/courses/:courseId`
- `POST /api/v1/courses/:courseId/publish`

## Moderation, Safety, Privacy & Admin (Phase 11)
- `GET /api/v1/blocks`
- `POST /api/v1/blocks/:userId`
- `DELETE /api/v1/blocks/:userId`
- `POST /api/v1/reports`
- `POST /api/v1/me/deactivate`
- `GET /api/v1/admin/reports` *(MODERATOR/ADMIN)*
- `PATCH /api/v1/admin/reports/:reportId` *(MODERATOR/ADMIN)*
- `GET /api/v1/admin/audit-events` *(ADMIN)*
