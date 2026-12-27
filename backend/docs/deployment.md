# RAFTER Backend Deployment Guide — ECS on EC2 (Budget Mode)

Follows Sections 6–10 of `rafter_backend_aws_deployment_handbook.md` for **0–1,000 users** on a tight budget.

## 1. Local Docker Verification (Section 9)
```bash
cd backend
docker build -t rafter-backend:local .
docker run --rm -p 4000:4000 --env-file .env rafter-backend:local
curl http://127.0.0.1:4000/health
```
Or via Compose:
```bash
docker compose up --build
```

## 2. One-Time AWS Setup (Mumbai `ap-south-1`, Section 10)
1. **Billing safety:** Enable root MFA, create AWS Budgets alerts ($5 / $10 / $20). Skip NAT Gateway, ALB, RDS, Redis, and EKS.
2. **ECR repository:** Create private repo `rafter-backend` and apply `infrastructure/ecr/lifecycle-policy.json`.
3. **CloudWatch Logs:** Create log group `/ecs/rafter-api` with **7–14 days** retention.
4. **SSM Parameter Store:** Store production `DATABASE_URL` as SecureString at `/rafter/prod/DATABASE_URL`.
5. **IAM roles (least privilege):**
   - `rafter-ecs-task-execution-role` — attach `AmazonECSTaskExecutionRolePolicy` + `ssm:GetParameters` for `/rafter/prod/*`.
   - `rafter-ecs-task-role` — attach `infrastructure/iam/ecs-task-role-policy.json` (replace `ACCOUNT_ID` and bucket/domain).
   - GitHub Actions OIDC role — attach `infrastructure/iam/github-actions-deploy-policy.json`.
6. **S3 (Section 7):** Create private bucket `rafter-user-media-prod` (Block Public Access ON, SSE-S3 ON) and apply `infrastructure/s3/cors.json`.
7. **SES (Section 8):** Verify domain, add DKIM/SPF/DMARC DNS records, set `SES_ENABLED=true` and `SES_FROM_EMAIL` only after verification.
8. **ECS Cluster & EC2 Host:**
   - Cluster: `rafter-prod`
   - 1 small ECS-optimized Amazon Linux EC2 instance (e.g. `t3.small`) in a public subnet with restricted Security Group (SSH only from your IP; HTTP/HTTPS `80/443`).
   - Do **not** expose container port `4000` publicly; terminate TLS with `infrastructure/nginx/rafter-api.conf` + Certbot.
9. **Task Definition & Service:** Register `infrastructure/ecs/task-definition.ec2.json` and create ECS service `rafter-api` (`desiredCount: 1`).

## 3. Rollback
1. Open ECS → Cluster `rafter-prod` → Service `rafter-api`.
2. Update the service to the previous known-good `rafter-api:<revision>` (tagged `sha-<previous-commit>` in ECR).
3. Wait for service stability and verify `GET /health` and `GET /ready`.
