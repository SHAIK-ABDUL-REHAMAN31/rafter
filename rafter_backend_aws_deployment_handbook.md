# Rafter Backend & AWS Deployment Handbook
## Production-minded starter architecture for 0–1,000 users

**Version:** 1.0  
**Stack:** Next.js frontend + Node.js/Express API + Amazon ECS + Amazon EC2 capacity (budget mode) + Supabase PostgreSQL/Auth + S3 + SES + ECR + GitHub Actions  
**Audience:** Founder/developer deploying an early Rafter beta  
**Important:** This is an implementation guide and architecture blueprint, not a complete feature-coded backend. Adapt all example names, routes, environment variables, and policies to your repository before production.

---

# 1. Goals, assumptions, and architecture decision

Rafter is a combined student/professional platform with profiles, connections, posts, comments, reactions, jobs, applications, events, courses, project showcases, notifications, and private messaging.

This guide assumes:
- First stage: 0–1,000 registered users.
- A modest number of concurrent users; 1,000 registered users does **not** mean 1,000 concurrent users.
- Frontend: Next.js/React.
- Backend: Node.js + Express, written in JavaScript or TypeScript.
- Database and auth: Supabase PostgreSQL + Supabase Auth.
- AWS: ECS for container orchestration, ECR for image registry, S3 for files, SES for transactional email, IAM for permissions, CloudWatch for logs.
- Budget is tight. Prefer ECS on a small EC2 instance over always-on Fargate plus ALB/NAT if the monthly budget is only ₹500–₹1,000. ECS is the orchestrator; EC2 is the compute capacity. This still uses ECS, but you manage the host.
- If you specifically require Fargate, use the Fargate alternative section and recalculate costs before creating resources.

## Recommended initial architecture

```text
Browser / Mobile
       |
       +---- Next.js frontend (hosting provider)
       |
       +---- HTTPS API: api.rafter.yourdomain
                         |
                    ECS Service
                  (one backend task)
                         |
              ECS on one EC2 instance
              Docker container / Express
                  /       |       \
                 /        |        \
          Supabase      S3          SES
       PostgreSQL/Auth  media     email
```

Supporting services:
- ECR: private Docker image repository.
- IAM: least-privilege roles for ECS task, EC2 host, and CI/CD.
- CloudWatch: container logs, basic alarms.
- GitHub Actions: tests, image build, ECR push, deployment.
- Cloudflare DNS or Route 53: domain DNS.
- HTTPS: ACM with an Application Load Balancer (more managed but adds fixed cost), or Nginx + Let's Encrypt on the EC2 host (budget mode).

## Key trade-off

A single EC2 host running ECS has a single point of failure and requires OS patching, disk monitoring, and recovery planning. It is suitable for an early beta, not a high-availability guarantee. Back up data in Supabase and S3; keep deployment reproducible so a replacement host can be provisioned.

---

# 2. AWS account and billing safety

Before deploying:
1. Enable MFA on the AWS root account.
2. Do not use root access keys.
3. Create a billing budget and alerts (e.g. $5, $10, $20 actual and forecast).
4. Review the Free Tier/credit expiration and service eligibility in Billing.
5. Understand that credits offset eligible charges; they do not mean resources are permanently free.
6. Check the billing region and prices before creating services.
7. Avoid NAT Gateway, idle ALB, multiple EC2 instances, and large log retention during the beta unless needed.
8. Set CloudWatch log retention (e.g. 7 or 14 days) instead of infinite retention.
9. Delete unused EBS volumes, snapshots, public IPs, and ECR images.
10. Review billing weekly during the first month.

AWS costs vary by region, resource type, transfer, tax, and current pricing. Do not treat example cost ranges as a quote.

---

# 3. AWS services: what to create and what to skip

| Service | Use now? | Purpose |
|---|---|---|
| ECS | Yes | Schedule/manage backend container |
| EC2 | Yes, budget ECS capacity | Small host running ECS agent/container runtime |
| ECR | Yes | Private Docker image registry |
| IAM | Yes | Roles and restricted permissions |
| VPC/Subnets/Security Groups | Yes | Network isolation and firewall |
| CloudWatch Logs | Yes | Backend logs and troubleshooting |
| S3 | Optional but useful | Uploaded images, resumes, attachments |
| SES | Yes, after domain verification | Transactional email delivery |
| Supabase | Yes, outside AWS | PostgreSQL, Auth, RLS, optionally Storage/Realtime |
| ALB + ACM | Optional | Managed HTTPS and stable routing; adds recurring cost |
| NAT Gateway | Avoid initially | High fixed cost; not required in the simple public-subnet design |
| RDS | No | Supabase is already your database |
| ElastiCache Redis | No initially | Add only when a measured need exists |
| EKS/Kubernetes | No | Unnecessary operational overhead |
| SQS | Later | Add for reliable background jobs if needed |
| CloudFront | Later | CDN for S3 media if usage justifies it |
| Route 53 | Optional | Cloudflare can provide DNS |
| Secrets Manager | Optional | Managed secret storage; adds usage charges. ECS secrets can reference it |
| ECS Fargate | Alternative | Managed compute; generally costs more for always-on small workloads |

---

# 4. Backend repository layout

Use a modular monolith first. Do not split every feature into a microservice.

Example TypeScript layout:

```text
rafter-backend/
├── src/
│   ├── app.ts
│   ├── server.ts
│   ├── config/
│   │   ├── env.ts
│   │   ├── supabase.ts
│   │   ├── aws.ts
│   │   └── logger.ts
│   ├── middleware/
│   │   ├── authenticate.ts
│   │   ├── authorize.ts
│   │   ├── validate.ts
│   │   ├── rateLimit.ts
│   │   ├── errorHandler.ts
│   │   └── requestId.ts
│   ├── modules/
│   │   ├── profiles/
│   │   ├── connections/
│   │   ├── posts/
│   │   ├── comments/
│   │   ├── reactions/
│   │   ├── jobs/
│   │   ├── applications/
│   │   ├── events/
│   │   ├── courses/
│   │   ├── conversations/
│   │   ├── messages/
│   │   ├── notifications/
│   │   └── uploads/
│   ├── services/
│   │   ├── email.service.ts
│   │   ├── storage.service.ts
│   │   └── notification.service.ts
│   ├── routes/
│   │   └── index.ts
│   └── utils/
│       ├── ApiError.ts
│       └── pagination.ts
├── tests/
├── migrations/                 # SQL migrations / Supabase CLI migrations
├── Dockerfile
├── docker-compose.yml
├── .dockerignore
├── package.json
├── package-lock.json
├── tsconfig.json
└── README.md
```

Keep each module organized as:
- route: HTTP path and middleware composition
- controller: request/response handling
- service: business rules
- repository/data layer: database access
- schema: request validation

Do not put all logic in one Express route file.

---

# 5. Core backend conventions

## API prefix and versioning

Use:
- `https://api.rafter.yourdomain.com/api/v1/...`

Example routes:
- `GET /health`
- `GET /api/v1/me`
- `PATCH /api/v1/profiles/me`
- `POST /api/v1/connections/:userId/request`
- `GET /api/v1/feed`
- `POST /api/v1/posts`
- `POST /api/v1/jobs`
- `POST /api/v1/jobs/:jobId/applications`
- `GET /api/v1/notifications`
- `POST /api/v1/conversations`
- `GET /api/v1/conversations/:id/messages`
- `POST /api/v1/conversations/:id/messages`
- `POST /api/v1/uploads/presign`

## Standard response

Success:
```json
{
  "success": true,
  "data": {},
  "meta": {}
}
```

Error:
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "requestId": "..."
  }
}
```

Use proper HTTP status codes: 200, 201, 204, 400, 401, 403, 404, 409, 422, 429, 500.

## Pagination

Use cursor pagination for feeds and messages. Avoid large `OFFSET` scans.

Example:
`GET /api/v1/feed?limit=20&cursor=<last-created-at-or-id>`

Validate limit and cap it (e.g. 50).

## Health endpoint

Expose:
- `/health` for process health (fast, no secrets).
- `/ready` for readiness (optional Supabase connectivity check with timeout).

Do not return secret values or detailed infrastructure information from health routes.

---

# 6. Supabase database and authentication

Supabase is the system of record for user and product data. Keep PostgreSQL hosted by Supabase; do not install a second database on the ECS EC2 host.

## Suggested initial entities

| Table | Important fields (illustrative) |
|---|---|
| profiles | id (auth user UUID), display_name, username, avatar_path, headline, user_type, created_at |
| connections | id, requester_id, recipient_id, status, created_at |
| posts | id, author_id, body, media_paths, visibility, created_at |
| comments | id, post_id, author_id, body, created_at |
| reactions | id, post_id, user_id, reaction_type, created_at |
| jobs | id, recruiter_id, title, company, location, description, status, created_at |
| applications | id, job_id, applicant_id, status, resume_path, created_at |
| events | id, creator_id, title, description, starts_at, location, status |
| event_registrations | id, event_id, user_id, status, created_at |
| courses | id, creator_id, title, description, status |
| conversations | id, type, created_by, created_at |
| conversation_members | conversation_id, user_id, role, joined_at |
| messages | id, conversation_id, sender_id, body, attachment_path, created_at |
| notifications | id, user_id, type, payload, read_at, created_at |

These are conceptual starting points, not final migrations. Define constraints, foreign keys, indexes, privacy and deletion rules before implementation.

## Supabase Auth flow

Recommended:
1. Frontend registers/logs in using Supabase Auth.
2. Supabase returns an access token.
3. Frontend sends `Authorization: Bearer <access_token>` to Express.
4. Express validates the token with Supabase Auth/JWKS or a supported server-side verification method.
5. Backend derives user ID from the validated token; never trust a user ID sent in request body for identity.
6. Backend checks authorization and database RLS/permissions.
7. Refresh tokens stay in the client auth flow; do not log them.

Never expose the Supabase service-role key to browser code. It bypasses RLS and must be treated as a high-privilege secret. Use it only in trusted backend code when necessary, and still enforce application-level authorization.

## RLS

Enable and test RLS on tables accessible through Supabase client APIs. Example principles:
- A user can edit their own profile, not another user's.
- Private messages are readable only by conversation members.
- Job applications are readable by applicant and authorized recruiter/owner.
- Private documents are not publicly readable.
- Public posts follow explicit visibility rules.

Do not blindly copy a generic policy into production; test each role and use case.

## Indexes to consider

- `profiles(username)` unique
- `connections(requester_id, recipient_id)` unique pair
- `connections(recipient_id, status)`
- `posts(author_id, created_at desc)`
- `posts(created_at desc)`
- `comments(post_id, created_at)`
- `reactions(post_id, user_id)` unique
- `jobs(status, created_at desc)`
- `applications(job_id, applicant_id)` unique
- `messages(conversation_id, created_at desc)`
- `conversation_members(user_id, conversation_id)`
- `notifications(user_id, created_at desc)`

Measure queries before adding many indexes; indexes consume storage and slow writes.

## Database connection strategy

- Use Supabase's recommended connection pooler/connection string for the backend's connection style.
- Avoid opening a new database connection per HTTP request.
- Set sensible pool limits and connection timeouts.
- If using Supabase JS client, reuse one client instance per process.
- Add request timeouts and retry only safe transient operations.
- Never retry writes blindly without idempotency protections.

---

# 7. S3 file storage (optional at launch)

You may start with Supabase Storage and add S3 later. If choosing S3 now:

## Bucket setup
- Create one bucket such as `rafter-user-media-prod`.
- Keep Block Public Access enabled.
- Enable default encryption (SSE-S3 is suitable for a basic setup).
- Choose a region close to your compute/user base and check pricing.
- Do not store files in the container filesystem; containers are replaceable.
- Avoid making resumes or private documents public.

## Upload pattern

Recommended presigned upload:
1. Authenticated user requests an upload URL from Express.
2. Express checks file type, size, ownership and purpose.
3. Express creates a short-lived S3 presigned URL for a generated object key.
4. Client uploads directly to S3.
5. Client confirms upload; backend checks metadata and records object key in Supabase.
6. Private downloads use short-lived presigned GET URLs or a controlled proxy.

Example key format:
`users/<user-uuid>/avatars/<random-id>.webp`
`users/<user-uuid>/resumes/<random-id>.pdf`
`posts/<post-uuid>/<random-id>.webp`

Never use the original user filename as the object key. Do not trust browser MIME type alone. Validate actual file format, size, and scanning needs. Consider image re-encoding for public images.

## CORS
Configure S3 CORS only for the frontend domain and required methods/headers. CORS is not access control; bucket policies and signed URLs provide authorization.

---

# 8. Amazon SES email

Use SES for custom backend transactional email:
- welcome / account messages
- job application confirmations
- recruiter updates
- connection notifications
- event confirmations
- security alerts
- optional digest emails

Supabase Auth verification and password reset emails can use Supabase's SMTP configuration pointing to SES, so those flows do not need to be implemented in Express.

## SES setup
1. Verify your sending domain in SES.
2. Add DNS verification and DKIM records.
3. Configure SPF and DMARC in DNS (coordinate with existing mail provider).
4. Start in sandbox; request production sending access.
5. Create an IAM role policy restricted to SES send actions and verified identity where possible.
6. Attach permission to ECS task role.
7. Use AWS SDK v3 in Node.js.
8. Handle bounce/complaint events and suppress invalid addresses.
9. Use templates and plain-text alternatives.
10. Rate-limit and prevent abuse of email-triggering endpoints.

Do not send marketing campaigns from a transactional setup without consent, unsubscribe handling, and compliance review.

---

# 9. Docker configuration

## Dockerfile (TypeScript example)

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

For JavaScript without a build step, use a simpler single-stage image or multi-stage image that installs production dependencies only. Confirm Node version matches your tested runtime and dependencies.

## .dockerignore

```text
node_modules
.env
.env.*
.git
coverage
logs
*.log
Dockerfile*
docker-compose*
README.md
```

## Local compose (development only)

```yaml
services:
  api:
    build: .
    ports:
      - "3000:3000"
    env_file:
      - .env
    environment:
      NODE_ENV: development
    restart: unless-stopped
```

Do not use local Compose as your production secret manager. ECS task definitions should reference Secrets Manager or securely supplied environment values.

## Container requirements
- Listen on `0.0.0.0:3000` inside container.
- Add `/health`.
- Handle SIGTERM and close server gracefully.
- Do not write durable user uploads to local disk.
- Log to stdout/stderr.
- Run as non-root.
- Keep image small and scan dependencies.
- Pin image tags or use immutable commit SHA tags; avoid `latest` for production releases.

---

# 10. ECS deployment option A: ECS on EC2 (budget mode)

This is the recommended cost-conscious ECS configuration if you want ECS but need a small monthly bill.

## Resources
- One ECS cluster: `rafter-prod`
- One EC2 instance sized modestly (e.g. t3.small or an eligible equivalent; verify regional price and free-credit eligibility)
- ECS-optimized Amazon Linux image or supported ECS host configuration
- One ECS service: `rafter-api`
- One task definition: `rafter-api`
- Desired count: 1
- ECR repository: `rafter-backend`
- CloudWatch log group: `/ecs/rafter-api`
- One VPC, public subnet for budget single-host pattern
- Security group restricts inbound API traffic to proxy/load balancer or required public ports
- Supabase remains external managed database

**Caution:** ECS on EC2 means you manage the host OS, updates, disk, ECS agent health and recovery. A single instance is not highly available.

## Network choices
Budget pattern:
- EC2 host in public subnet with public IP.
- Security group permits SSH only from your IP, and HTTP/HTTPS or required API ingress.
- Container port should not be exposed broadly if Nginx is used on host.
- No NAT Gateway.
- Keep task and host security configuration minimal and review carefully.

More managed pattern:
- ALB in public subnets.
- ECS task in private subnet.
- NAT Gateway or VPC endpoints for outbound access.
- This is more secure/managed but can exceed the early budget due to ALB/NAT fixed charges.

Do not place a private task behind an ALB without designing outbound connectivity for ECR pulls, logs, SES, and other AWS endpoints.

## ECS task sizing
For an API with light traffic, start with a small task allocation and monitor:
- CPU utilization
- memory utilization
- task restarts
- response latency
- Supabase connection and query latency

Do not assume 0.25 vCPU / 0.5 GB is sufficient for all Rafter modules. Load test and increase resources when needed.

---

# 11. ECS deployment option B: Fargate

Use this if you value no EC2 host maintenance and can accept higher cost.

Create:
- ECS cluster `rafter-prod`
- Fargate task definition, Linux/x86_64 unless dependencies require otherwise
- CPU/memory pair supported by Fargate (verify current valid combinations)
- One task, desired count 1
- ECR image
- CloudWatch log group
- Task execution role
- Task role
- Security group
- VPC/subnets
- Public IP or load balancer routing as designed

A single Fargate task with a public IP can be cheaper than an ALB-based design, but direct task IP can change when tasks are replaced. You need a stable routing mechanism, deployment strategy and HTTPS solution. A public ALB is more conventional but has a fixed cost.

Always calculate the whole bill: task compute + public IPv4 + load balancer (if used) + logs + data transfer + any NAT.

---

# 12. IAM roles (least privilege)

Create separate roles; do not reuse one administrator role everywhere.

## ECS task execution role
Purpose: ECS agent pulls image from ECR, writes logs, retrieves configured secrets.
- Start from the AWS-managed `AmazonECSTaskExecutionRolePolicy`.
- Add only needed secret retrieval permissions if using Secrets Manager/Parameter Store.
- Do not grant S3 or SES business access unless required.

## ECS task role
Purpose: permissions used by the application inside the container.
Add only what the backend needs:
- SES send permission for verified sender identity
- S3 actions on the specific bucket/prefix if backend directly reads/writes objects
- No `s3:*` on all buckets
- No `ses:*` on all identities
- No administrator access

If uploads use presigned URLs, backend still needs limited S3 signing permissions for the intended bucket/object actions.

## EC2 instance role (ECS on EC2)
Purpose: ECS host agent and image/log operations.
- Use ECS-optimized host setup and required ECS instance role permissions.
- Do not attach application SES/S3 permissions to the host unless the host itself needs them.
- Avoid long-lived AWS keys on the instance.

## GitHub Actions deployment role
Preferred:
- Use GitHub OIDC federation.
- Trust only your repository and intended branch/environment.
- Allow ECR push to the specific repository.
- Allow ECS task/service update for the specific cluster/service and `iam:PassRole` only for the exact ECS roles needed.
- Avoid permanent AWS access keys in GitHub secrets.

---

# 13. ECR repository and image release

1. Create private ECR repository `rafter-backend`.
2. Enable image scanning if available/appropriate.
3. Set lifecycle policy to retain a limited number of recent images (e.g. 10–20) and remove old untagged images.
4. Tag images with Git commit SHA and optionally release version.
5. Push image from GitHub Actions.
6. Update ECS task definition to new immutable image tag.
7. Deploy and verify health.
8. Keep previous image tag for rollback.

Do not deploy production using an unpinned `latest` tag.

---

# 14. GitHub Actions CI/CD

Recommended pipeline:
1. On pull request: install dependencies, lint, unit tests, build.
2. On merge to main: run tests, build Docker image.
3. Authenticate to AWS using OIDC.
4. Push image to ECR.
5. Register new ECS task definition revision.
6. Update ECS service.
7. Wait for service stability.
8. Check `/health` and logs.
9. Roll back if deployment fails (implement and test rollback procedure).

Deployment should not run database destructive migrations automatically without a reviewed migration strategy.

Keep GitHub secrets limited. Prefer OIDC to long-lived AWS keys. Application secrets belong in AWS secret storage or a secure deployment mechanism, not in the image or source code.

---

# 15. API security checklist

- HTTPS only in production.
- Validate Supabase JWTs.
- Enforce ownership and role authorization on every protected endpoint.
- Validate all request bodies, query parameters and path parameters.
- Rate limit login, OTP, upload URL generation, connection requests, messaging and email triggers.
- Restrict CORS to exact frontend origins.
- Set Helmet/security headers.
- Use request IDs and structured logs.
- Do not log access tokens, OTPs, passwords, service-role keys, presigned URLs or message contents unnecessarily.
- Protect against mass assignment: whitelist editable profile fields.
- Prevent IDOR: check whether the requester is allowed to access each record.
- Use idempotency keys for sensitive duplicate operations such as applications/payments if relevant.
- Apply content moderation/reporting controls to public posts and uploads.
- Set upload limits and validate content.
- Keep dependency updates and vulnerability scans routine.
- Have account deletion and data retention procedures.
- Review privacy policy, terms, consent and applicable Indian data-protection obligations before public launch.

---

# 16. Realtime chat and notifications

For 0–1,000 users:
- Start with Supabase Realtime if it covers the chat design.
- Or use one Socket.IO server in the backend container.
- Persist every message in PostgreSQL.
- Authenticate each socket connection with a verified token.
- Check conversation membership for every message/read event.
- Paginate history.
- Use typing/presence as ephemeral events, not permanent DB rows.
- Store unread count or derive it with a sensible query.
- Email only important events or user-configured digests; do not email every chat message.
- A single ECS task does not need Redis for Socket.IO coordination.
- If running multiple tasks later, add a shared adapter/broker and plan sticky sessions/load balancing as required.

---

# 17. Monitoring, logs, backup, recovery

## CloudWatch
- Log group: `/ecs/rafter-api`
- Retention: 7–14 days initially
- Alarms: EC2 CPU, memory if agent metrics enabled, disk usage, task restart/deployment failure, API 5xx rate
- Avoid verbose debug logs in production

## Application metrics
Track:
- API request count and latency
- 4xx/5xx rates
- Supabase query latency/errors
- email send failures/bounces
- upload failures
- Socket.IO connection count
- CPU/memory
- disk usage

## Recovery
- Supabase backups and point-in-time recovery depend on plan; verify your selected plan and backup window.
- Export critical data or maintain tested backups as appropriate.
- S3 versioning is optional; it can add storage cost.
- Keep infrastructure settings and deployment scripts in version control.
- Test rebuilding the ECS host and redeploying the backend.
- Keep previous Docker image versions for rollback.

---

# 18. Cost control

For a budget deployment, calculate all resources before creating them.

Potential monthly costs:
- EC2 instance for ECS capacity
- EBS disk
- Public IPv4
- ECR image storage
- CloudWatch logs and metrics
- S3 storage and request charges
- SES email volume
- Data transfer
- ALB if used
- NAT Gateway if used
- Supabase plan (outside AWS)
- Frontend hosting plan (outside AWS)

Avoid:
- NAT Gateway without a clear need
- Always-on ALB if budget cannot support it
- multiple EC2 hosts before load requires it
- large CloudWatch retention
- excessive ECR image retention
- storing media in PostgreSQL
- duplicating database/auth/storage services without a reason

Set AWS Budgets at several thresholds and check actual cost weekly. AWS credits may cover eligible charges temporarily; verify account plan, eligible services and credit expiration in Billing.

---

# 19. Deployment checklist

## Before launch
- [ ] Production Supabase project created
- [ ] RLS policies reviewed and tested
- [ ] Database schema migrations versioned
- [ ] Auth token verification implemented
- [ ] Backend validation and authorization tested
- [ ] Health endpoint works
- [ ] Docker image builds locally
- [ ] No secrets in repository/image
- [ ] ECS roles are least privilege
- [ ] ECR repository created
- [ ] ECS cluster/task/service created
- [ ] Network/security group reviewed
- [ ] HTTPS and domain configured
- [ ] CORS set to frontend origin
- [ ] SES domain verified, DKIM/SPF/DMARC reviewed
- [ ] SES production access requested if required
- [ ] S3 bucket private and upload flow tested if using S3
- [ ] CloudWatch logs and retention configured
- [ ] Billing alerts configured
- [ ] Backups and restore/recovery tested
- [ ] Load test and basic security test performed
- [ ] Privacy policy, terms and account deletion flow prepared

## After launch
- [ ] Check logs daily during beta
- [ ] Review billing weekly
- [ ] Monitor memory, CPU and database latency
- [ ] Patch host and dependencies
- [ ] Review SES bounce/complaint rates
- [ ] Remove unused resources
- [ ] Test rollback after releases
- [ ] Upgrade only when measurements justify it

---

# 20. Suggested build sequence

1. Finalize backend API and module structure locally.
2. Configure Supabase schema, Auth and RLS.
3. Implement health endpoint and request validation.
4. Implement profile and core user APIs.
5. Implement posts/connections/jobs/events in modular form.
6. Implement notifications and chat.
7. Add S3 upload flow if needed.
8. Add SES transactional emails.
9. Build and test Docker image locally.
10. Create ECR repository and IAM roles.
11. Create ECS cluster and compute capacity.
12. Deploy one backend task/service.
13. Configure HTTPS/domain and frontend API URL.
14. Add GitHub Actions CI/CD.
15. Configure monitoring, backups and billing alerts.
16. Run load/security tests.
17. Launch a small invite-only beta.
18. Review usage and costs before scaling.

---

# 21. Official documentation

- ECS: https://docs.aws.amazon.com/AmazonECS/latest/developerguide/Welcome.html
- ECS on EC2: https://docs.aws.amazon.com/AmazonECS/latest/developerguide/launch_container_instance.html
- Fargate: https://docs.aws.amazon.com/AmazonECS/latest/developerguide/AWS_Fargate.html
- ECR: https://docs.aws.amazon.com/AmazonECR/latest/userguide/what-is-ecr.html
- IAM roles for tasks: https://docs.aws.amazon.com/AmazonECS/latest/developerguide/task-iam-roles.html
- ECS task execution role: https://docs.aws.amazon.com/AmazonECS/latest/developerguide/task_execution_IAM_role.html
- S3 presigned URLs: https://docs.aws.amazon.com/AmazonS3/latest/userguide/PresignedUrlUploadObject.html
- SES: https://docs.aws.amazon.com/ses/latest/dg/Welcome.html
- Supabase Auth: https://supabase.com/docs/guides/auth
- Supabase RLS: https://supabase.com/docs/guides/database/postgres/row-level-security
- Supabase connection pooling: https://supabase.com/docs/guides/database/connecting-to-postgres
- GitHub Actions OIDC with AWS: https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/oidc-in-aws

---

## Final recommendation

For Rafter's first 0–1,000 users, use **one modular Node.js backend container managed by ECS, on a small EC2 capacity for cost control**, with Supabase as the managed database/Auth, S3 only for files that need it, SES for transactional email, ECR for images, IAM least-privilege roles, and CloudWatch for logs.

This avoids paying for a separate database, Redis, Kubernetes, multiple backend services, or a NAT Gateway at launch. Revisit Fargate, ALB, autoscaling, queues and multi-task deployment after traffic, reliability requirements, and revenue justify them.
