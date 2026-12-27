# RAFTER Free-Plan AWS Bootstrap Script (Mumbai ap-south-1)
# Safe to run locally after:
#   1) Installing AWS CLI (https://awscli.amazonaws.com/AWSCLIV2.msi)
#   2) Running: aws configure  (use a temporary scoped IAM user, NOT root keys; delete key afterward)
#
# Creates only credit-safe resources ($0/minimal cost on AWS Free Plan):
#   - ECR repository `rafter-backend` + lifecycle policy
#   - CloudWatch log group `/ecs/rafter-api` (7-day retention)
#   - Private S3 bucket `rafter-user-media-prod` (Block Public Access ON, SSE-S3, CORS)
#   - IAM roles `rafter-ecs-task-execution-role`, `rafter-ecs-task-role`, `rafter-ecs-instance-role`
#   - ECS cluster `rafter-prod` (Container Insights OFF = $0 extra)
#   - SSM Parameter Store Standard SecureString `/rafter/prod/DATABASE_URL` (read silently from backend/.env)

$ErrorActionPreference = "Continue"

$Region = "ap-south-1"
$Bucket = "rafter-user-media-prod"
$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$InfraDir = Join-Path $RepoRoot "infrastructure"
$EnvFile = Join-Path $RepoRoot "backend\.env"

function To-FileUri([string]$Path) {
  return "file://" + ($Path -replace "\\", "/")
}

function Invoke-AwsIgnoreExists([string[]]$AwsArgs) {
  $output = & aws @AwsArgs 2>&1
  if ($LASTEXITCODE -ne 0) {
    $text = $output -join "`n"
    if ($text -match "AlreadyExists|BucketAlreadyOwnedByYou|EntityAlreadyExists|ResourceAlreadyExistsException") {
      return
    }
    throw "AWS command failed ($LASTEXITCODE): aws $($AwsArgs -join ' ')`n$text"
  }
}

if (-not (Get-Command aws -ErrorAction SilentlyContinue)) {
  throw "AWS CLI not found. Install it from https://awscli.amazonaws.com/AWSCLIV2.msi"
}

Write-Host "Checking AWS caller identity..."
$Identity = & aws sts get-caller-identity --output json | ConvertFrom-Json
if ($LASTEXITCODE -ne 0) { throw "Failed to verify AWS identity. Run 'aws configure' first." }
Write-Host "Using AWS Account: $($Identity.Account) | ARN: $($Identity.Arn)"

Write-Host "`n1) Ensuring ECR repository + lifecycle policy..."
Invoke-AwsIgnoreExists @("ecr", "create-repository", "--repository-name", "rafter-backend", "--image-scanning-configuration", "scanOnPush=true", "--region", $Region)
Invoke-AwsIgnoreExists @("ecr", "put-lifecycle-policy", "--repository-name", "rafter-backend", "--region", $Region, "--lifecycle-policy-text", (To-FileUri (Join-Path $InfraDir "ecr\lifecycle-policy.json")))
Write-Host "   OK: ECR rafter-backend"

Write-Host "`n2) Ensuring CloudWatch log group (/ecs/rafter-api, 7-day retention)..."
Invoke-AwsIgnoreExists @("logs", "create-log-group", "--log-group-name", "/ecs/rafter-api", "--region", $Region)
Invoke-AwsIgnoreExists @("logs", "put-retention-policy", "--log-group-name", "/ecs/rafter-api", "--retention-in-days", "7", "--region", $Region)
Write-Host "   OK: /ecs/rafter-api"

Write-Host "`n3) Ensuring private S3 bucket ($Bucket)..."
Invoke-AwsIgnoreExists @("s3api", "create-bucket", "--bucket", $Bucket, "--region", $Region, "--create-bucket-configuration", "LocationConstraint=$Region")
Invoke-AwsIgnoreExists @("s3api", "put-public-access-block", "--bucket", $Bucket, "--public-access-block-configuration", "BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true")

$EncFile = Join-Path $env:TEMP "rafter-s3-enc.json"
'{"Rules":[{"ApplyServerSideEncryptionByDefault":{"SSEAlgorithm":"AES256"}}]}' | Set-Content -Path $EncFile -Encoding ascii
Invoke-AwsIgnoreExists @("s3api", "put-bucket-encryption", "--bucket", $Bucket, "--server-side-encryption-configuration", (To-FileUri $EncFile))
Remove-Item $EncFile -ErrorAction SilentlyContinue

$CorsRulesJson = Get-Content (Join-Path $InfraDir "s3\cors.json") -Raw
$CorsFile = Join-Path $env:TEMP "rafter-s3-cors.json"
"{`"CORSRules`":$CorsRulesJson}" | Set-Content -Path $CorsFile -Encoding ascii
Invoke-AwsIgnoreExists @("s3api", "put-bucket-cors", "--bucket", $Bucket, "--cors-configuration", (To-FileUri $CorsFile))
Remove-Item $CorsFile -ErrorAction SilentlyContinue
Write-Host "   OK: s3://$Bucket"

Write-Host "`n4) Ensuring least-privilege IAM roles..."
$EcsTrustFile = Join-Path $env:TEMP "rafter-ecs-trust.json"
'{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"ecs-tasks.amazonaws.com"},"Action":"sts:AssumeRole"}]}' | Set-Content -Path $EcsTrustFile -Encoding ascii

Invoke-AwsIgnoreExists @("iam", "create-role", "--role-name", "rafter-ecs-task-execution-role", "--assume-role-policy-document", (To-FileUri $EcsTrustFile))
Invoke-AwsIgnoreExists @("iam", "attach-role-policy", "--role-name", "rafter-ecs-task-execution-role", "--policy-arn", "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy")
Invoke-AwsIgnoreExists @("iam", "put-role-policy", "--role-name", "rafter-ecs-task-execution-role", "--policy-name", "RafterSsmRead", "--policy-document", (To-FileUri (Join-Path $InfraDir "iam\ecs-execution-role-policy.json")))

Invoke-AwsIgnoreExists @("iam", "create-role", "--role-name", "rafter-ecs-task-role", "--assume-role-policy-document", (To-FileUri $EcsTrustFile))
Invoke-AwsIgnoreExists @("iam", "put-role-policy", "--role-name", "rafter-ecs-task-role", "--policy-name", "RafterAppAccess", "--policy-document", (To-FileUri (Join-Path $InfraDir "iam\ecs-task-role-policy.json")))
Remove-Item $EcsTrustFile -ErrorAction SilentlyContinue
Write-Host "   OK: rafter-ecs-task-execution-role & rafter-ecs-task-role"

Write-Host "`n5) Ensuring ECS cluster (rafter-prod, Container Insights OFF)..."
Invoke-AwsIgnoreExists @("ecs", "create-cluster", "--cluster-name", "rafter-prod", "--region", $Region)
Write-Host "   OK: ECS cluster rafter-prod"

Write-Host "`n6) Ensuring SSM Parameter Store (/rafter/prod/DATABASE_URL, Standard tier)..."
if (-not (Test-Path $EnvFile)) {
  Write-Warning "backend\.env not found; skip SSM upload and add /rafter/prod/DATABASE_URL manually."
  exit 0
}
$DbLine = Get-Content $EnvFile | Where-Object { $_ -match "^DATABASE_URL=" } | Select-Object -First 1
if (-not $DbLine) {
  Write-Warning "DATABASE_URL not found in backend\.env."
  exit 0
}
$DbUrl = $DbLine.Substring("DATABASE_URL=".Length).Trim().Trim('"').Trim("'")
Invoke-AwsIgnoreExists @("ssm", "put-parameter", "--name", "/rafter/prod/DATABASE_URL", "--type", "SecureString", "--tier", "Standard", "--value", $DbUrl, "--overwrite", "--region", $Region)
Remove-Variable DbUrl, DbLine -ErrorAction SilentlyContinue
Write-Host "   OK: /rafter/prod/DATABASE_URL saved (value not printed)"

Write-Host "`nDONE! All credit-safe base AWS resources are ready in $Region."
