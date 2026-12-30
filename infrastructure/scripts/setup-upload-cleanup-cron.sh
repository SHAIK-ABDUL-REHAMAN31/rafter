#!/usr/bin/env bash
set -euo pipefail

# Schedules a daily cleanup job on the EC2 host to remove abandoned PENDING S3 uploads (>60 min).
# Run via AWS SSM Session Manager on the ECS EC2 host (no SSH required).

CRON_FILE="/etc/cron.d/rafter-upload-cleanup"

cat <<'EOF' > "$CRON_FILE"
SHELL=/bin/bash
PATH=/usr/local/sbin:/usr/local/bin:/sbin:/bin:/usr/sbin:/usr/bin
15 3 * * * root docker ps --filter "name=rafter-api" -q | head -n1 | xargs -r -I{} docker exec {} node dist/scripts/cleanup-abandoned-uploads.js >> /var/log/rafter-upload-cleanup.log 2>&1
EOF

chmod 0644 "$CRON_FILE"
echo "Installed daily S3 abandoned upload cleanup cron at $CRON_FILE (03:15 UTC)."
