import { createApp } from "./app";
import { parseEnv } from "./config/env";
import { createLogger } from "./config/logger";
import { checkDatabaseHealth, createPrismaClient } from "./integrations/database/prisma";
import { createEmailDispatcher } from "./integrations/email/email.service";
import { AwsS3StorageClient } from "./integrations/s3/s3.client";
import { SupabaseJwtVerifier } from "./integrations/supabase/jwt-verifier";
import { PrismaApplicationRepository } from "./modules/applications/applications.repository";
import { PrismaBookmarkRepository } from "./modules/bookmarks/bookmarks.repository";
import { PrismaCommentRepository } from "./modules/comments/comments.repository";
import { PrismaCommunityRepository } from "./modules/communities/communities.repository";
import { PrismaCompanyRepository } from "./modules/companies/companies.repository";
import { PrismaConnectionRepository } from "./modules/connections/connections.repository";
import { PrismaCourseRepository } from "./modules/courses/courses.repository";
import { PrismaEventRepository } from "./modules/events/events.repository";
import { PrismaJobRepository } from "./modules/jobs/jobs.repository";
import { PrismaMessagingRepository } from "./modules/messaging/messaging.repository";
import { PrismaModerationRepository } from "./modules/moderation/moderation.repository";
import { PrismaNotificationRepository } from "./modules/notifications/notifications.repository";
import { PrismaPostRepository } from "./modules/posts/posts.repository";
import { PrismaProfileRepository } from "./modules/profiles/profiles.repository";
import { PrismaProjectRepository } from "./modules/projects/projects.repository";
import { PrismaReactionRepository } from "./modules/reactions/reactions.repository";
import { PrismaSearchRepository } from "./modules/search/search.repository";
import { PrismaUploadRepository } from "./modules/uploads/uploads.repository";

async function startServer(): Promise<void> {
  const config = parseEnv();
  const logger = createLogger(config.logLevel);
  const prisma = createPrismaClient(config.databaseUrl);

  const jwtVerifier = new SupabaseJwtVerifier({
    supabaseUrl: config.supabaseUrl,
    jwksUrl: config.supabaseJwksUrl,
    jwtSecret: config.supabaseJwtSecret,
  });

  const s3Client = new AwsS3StorageClient(config.s3);
  const emailDispatcher = createEmailDispatcher(config.ses, logger);

  const app = createApp({
    config,
    logger,
    jwtVerifier,
    s3Client,
    emailDispatcher,
    checkReadiness: () => checkDatabaseHealth(prisma, config.readinessTimeoutMs),
    repositories: {
      profiles: new PrismaProfileRepository(prisma),
      posts: new PrismaPostRepository(prisma),
      reactions: new PrismaReactionRepository(prisma),
      comments: new PrismaCommentRepository(prisma),
      connections: new PrismaConnectionRepository(prisma),
      companies: new PrismaCompanyRepository(prisma),
      jobs: new PrismaJobRepository(prisma),
      applications: new PrismaApplicationRepository(prisma),
      notifications: new PrismaNotificationRepository(prisma),
      messaging: new PrismaMessagingRepository(prisma),
      uploads: new PrismaUploadRepository(prisma),
      events: new PrismaEventRepository(prisma),
      courses: new PrismaCourseRepository(prisma),
      moderation: new PrismaModerationRepository(prisma),
      bookmarks: new PrismaBookmarkRepository(prisma),
      communities: new PrismaCommunityRepository(prisma),
      projects: new PrismaProjectRepository(prisma),
      search: new PrismaSearchRepository(prisma),
    },
  });

  const server = app.listen(config.port, "0.0.0.0", () => {
    logger.info(
      {
        host: "0.0.0.0",
        port: config.port,
        env: config.nodeEnv,
        apiBasePath: config.apiBasePath,
        sesEnabled: config.ses.enabled,
        s3Configured: s3Client.isConfigured(),
      },
      "RAFTER backend server listening",
    );
  });

  let shuttingDown = false;
  const shutdown = async (signal: string): Promise<void> => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info({ signal }, "Graceful shutdown initiated");

    server.close(async (closeErr) => {
      if (closeErr) {
        logger.error({ err: closeErr }, "Error closing HTTP server");
      }
      try {
        await prisma.$disconnect();
      } catch (dbErr) {
        logger.error({ err: dbErr }, "Error disconnecting Prisma");
      }
      process.exit(closeErr ? 1 : 0);
    });

    setTimeout(() => {
      logger.error("Forced shutdown after timeout");
      process.exit(1);
    }, 10000).unref();
  };

  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));
}

startServer().catch((err) => {
  process.stderr.write(`Fatal startup error: ${err instanceof Error ? err.message : String(err)}\n`);
  process.exit(1);
});
