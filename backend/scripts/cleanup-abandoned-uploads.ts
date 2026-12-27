import { parseEnv } from "../src/config/env";
import { createLogger } from "../src/config/logger";
import { createPrismaClient } from "../src/integrations/database/prisma";
import { AwsS3StorageClient } from "../src/integrations/s3/s3.client";
import { PrismaProfileRepository } from "../src/modules/profiles/profiles.repository";
import { PrismaUploadRepository } from "../src/modules/uploads/uploads.repository";
import { UploadService } from "../src/modules/uploads/uploads.service";

async function main(): Promise<void> {
  const config = parseEnv();
  const logger = createLogger(config.logLevel);
  const prisma = createPrismaClient(config.databaseUrl);

  const olderThanMinutes = Number(process.env.UPLOAD_CLEANUP_AGE_MINUTES ?? "60");
  const limit = Number(process.env.UPLOAD_CLEANUP_BATCH_SIZE ?? "100");

  try {
    const uploadService = new UploadService(
      new PrismaUploadRepository(prisma),
      new PrismaProfileRepository(prisma),
      new AwsS3StorageClient(config.s3),
    );
    const result = await uploadService.cleanupAbandonedUploads(
      Number.isFinite(olderThanMinutes) && olderThanMinutes > 0 ? olderThanMinutes : 60,
      Number.isFinite(limit) && limit > 0 ? Math.min(limit, 500) : 100,
    );
    logger.info(result, "Abandoned uploads cleanup completed");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  process.stderr.write(`Cleanup failed: ${err instanceof Error ? err.message : String(err)}\n`);
  process.exit(1);
});
