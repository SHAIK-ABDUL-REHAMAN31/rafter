# RAFTER Operational Runbooks (Phase 16)

Concise recovery procedures for beta/production operations (`rafter-prod` in `ap-south-1`).

## 1. Backend Unavailable
1. Check `GET https://api.rafter.yourdomain.com/health` and `/ready`.
2. Inspect ECS cluster `rafter-prod` → service `rafter-api` running task count.
3. Review CloudWatch log group `/ecs/rafter-api` for crash loops or startup `Invalid environment configuration`.
4. If the EC2 host is unreachable, verify Security Group inbound rules (`80/443`), disk space, and reboot/replace the host via ECS cluster capacity.

## 2. ECS Task Failing Health Check
1. Confirm container listens on `0.0.0.0:4000` and `/health` responds `200` within 5 seconds.
2. Check if `/health` is blocked by memory exhaustion (`MemoryUtilization` alarm) or missing `DATABASE_URL` secret.
3. Inspect the stopped task's `stoppedReason` and CloudWatch exit code.

## 3. Supabase Connection Issue
1. Check Supabase Dashboard project status (ensure Free-tier project is not paused).
2. Confirm `DATABASE_URL` uses the IPv4-compatible **Session pooler** (`aws-1-eu-west-1.pooler.supabase.com:5432`) with `?sslmode=require`.
3. Verify `READINESS_TIMEOUT_MS` (3000–5000ms) accounts for cross-region TLS latency.

## 4. Deployment Rollback
1. Open ECS → Cluster `rafter-prod` → Service `rafter-api`.
2. Update service to the previous known-good task definition revision (immutable `sha-<commit>` tag in ECR).
3. Wait for steady state, then verify `GET /health` and `GET /ready`.

## 5. Secret Rotation
1. Rotate the secret at the source provider (Supabase DB password / Google OAuth secret / SES credentials).
2. Update SSM Parameter Store `/rafter/prod/DATABASE_URL` (or `.env.local` for frontend public keys).
3. Force a new ECS deployment so running tasks pick up the new value.
4. Revoke the old credential once verified.

## 6. S3 Upload Failure
1. Verify `S3_BUCKET_NAME`, bucket region (`ap-south-1`), and `infrastructure/s3/cors.json` allowed origins.
2. Verify `rafter-ecs-task-role` has `s3:PutObject`, `s3:GetObject`, `s3:DeleteObject`, `s3:HeadObject` on `uploads/*`.
3. Check MIME type, file extension, and byte-size limits in `src/modules/uploads/uploads.schemas.ts`.

## 7. Account Abuse / Spam Wave
1. Review open reports via `GET /api/v1/admin/reports?status=OPEN` (admin/moderator token).
2. Temporarily lower `RATE_LIMIT_MAX_WRITE` / `RATE_LIMIT_MAX_STRICT` via task definition env vars.
3. Deactivate abusive accounts (`is_active = false`) and resolve reports via `PATCH /api/v1/admin/reports/:reportId`.

## 8. Suspected Data Exposure
1. Immediately rotate affected secrets/keys and revoke active Supabase Auth sessions.
2. Inspect `audit_events` (`GET /api/v1/admin/audit-events`) and CloudWatch logs for anomalous `requestId` / `userId` activity.
3. Assess impacted scope and notify affected users per legal/privacy obligations.

## 9. User Data Deletion Request
1. Soft-deactivate account via `POST /api/v1/me/deactivate` (immediately blocks API access).
2. Delete user-owned S3 objects under `uploads/*/<userId>/*`.
3. Execute approved cascading deletion on `profiles` / `auth.users` after verifying legal retention needs (e.g., audit records kept anonymized).
