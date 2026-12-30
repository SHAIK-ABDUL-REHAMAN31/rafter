import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import type { Logger } from "pino";
import type { AppConfig } from "./config/env";
import { createHttpLogger } from "./config/logger";
import type { EmailDispatcher } from "./integrations/email/email.service";
import type { S3StorageClient } from "./integrations/s3/s3.client";
import type { JwtVerifier } from "./integrations/supabase/jwt-verifier";
import { createAuthMiddleware } from "./middleware/auth.middleware";
import { createErrorMiddleware, notFoundHandler } from "./middleware/error.middleware";
import { requestIdMiddleware } from "./middleware/request-id.middleware";
import type { ApplicationRepository } from "./modules/applications/applications.types";
import type { BookmarkRepository } from "./modules/bookmarks/bookmarks.types";
import type { CommentRepository } from "./modules/comments/comments.types";
import type { CommunityRepository } from "./modules/communities/communities.types";
import type { CompanyRepository } from "./modules/companies/companies.types";
import type { ConnectionRepository } from "./modules/connections/connections.types";
import type { CourseRepository } from "./modules/courses/courses.types";
import type { EventRepository } from "./modules/events/events.types";
import type { JobRepository } from "./modules/jobs/jobs.types";
import type { MessagingRepository } from "./modules/messaging/messaging.types";
import type { ModerationRepository } from "./modules/moderation/moderation.types";
import type { NotificationRepository } from "./modules/notifications/notifications.types";
import type { PostRepository } from "./modules/posts/posts.types";
import type { ProfileRepository } from "./modules/profiles/profiles.types";
import type { ProjectRepository } from "./modules/projects/projects.types";
import type { ReactionRepository } from "./modules/reactions/reactions.types";
import type { SearchRepository } from "./modules/search/search.types";
import type { UploadRepository } from "./modules/uploads/uploads.types";
import { createHealthRouter } from "./routes/health.routes";
import { createApiV1Router } from "./routes/index";
import { Errors } from "./utils/errors";

export interface AppDependencies {
  config: AppConfig;
  logger: Logger;
  jwtVerifier: JwtVerifier;
  s3Client: S3StorageClient;
  emailDispatcher?: EmailDispatcher;
  checkReadiness: () => Promise<boolean>;
  repositories: {
    profiles: ProfileRepository;
    posts: PostRepository;
    reactions: ReactionRepository;
    comments: CommentRepository;
    connections: ConnectionRepository;
    companies: CompanyRepository;
    jobs: JobRepository;
    applications: ApplicationRepository;
    notifications: NotificationRepository;
    messaging: MessagingRepository;
    uploads: UploadRepository;
    events: EventRepository;
    courses: CourseRepository;
    moderation: ModerationRepository;
    bookmarks?: BookmarkRepository;
    communities?: CommunityRepository;
    projects?: ProjectRepository;
    search?: SearchRepository;
  };
}

/**
 * Constructs and configures the Express application following the Phase 1 middleware order.
 */
export function createApp(deps: AppDependencies): Express {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);

  // 1. Request ID / correlation ID
  app.use(requestIdMiddleware);

  // 2. Structured HTTP logging with credential redaction
  app.use(createHttpLogger(deps.logger));

  // 3. Helmet security headers
  app.use(helmet());

  // 4. CORS with explicit frontend origin allowlist
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) {
          callback(null, true);
          return;
        }
        if (deps.config.allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(Errors.forbidden("CORS origin not allowed"));
      },
      credentials: true,
      methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
      allowedHeaders: ["Authorization", "Content-Type", "X-Request-Id"],
    }),
  );

  // 5. JSON & URL-encoded body parsers with bounded payload limits
  app.use(express.json({ limit: "256kb" }));
  app.use(express.urlencoded({ extended: true, limit: "256kb" }));

  // 6 & 7. Health checks and API v1 routes (rate limits applied per route class)
  app.use(createHealthRouter({ checkReadiness: deps.checkReadiness }));

  const auth = createAuthMiddleware(deps.jwtVerifier, deps.repositories.profiles);
  app.use(
    deps.config.apiBasePath,
    createApiV1Router({
      auth,
      rateLimit: deps.config.rateLimit,
      s3Client: deps.s3Client,
      emailDispatcher: deps.emailDispatcher,
      repositories: deps.repositories,
    }),
  );

  // 8. 404 handler
  app.use(notFoundHandler);

  // 9. Central error handler
  app.use(createErrorMiddleware(deps.config.isProduction, deps.logger));

  return app;
}
