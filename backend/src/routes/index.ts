import { Router } from "express";
import type { EmailDispatcher } from "../integrations/email/email.service";
import type { S3StorageClient } from "../integrations/s3/s3.client";
import { SignedUrlResolver } from "../integrations/s3/signed-url-resolver";
import type { AuthMiddlewares } from "../middleware/auth.middleware";
import { createRateLimiter } from "../middleware/rate-limit.middleware";
import { ApplicationController } from "../modules/applications/applications.controller";
import { createApplicationRouter } from "../modules/applications/applications.routes";
import { ApplicationService } from "../modules/applications/applications.service";
import type { ApplicationRepository } from "../modules/applications/applications.types";
import { BookmarkController } from "../modules/bookmarks/bookmarks.controller";
import { createBookmarkRouter } from "../modules/bookmarks/bookmarks.routes";
import { BookmarkService } from "../modules/bookmarks/bookmarks.service";
import type { BookmarkRepository } from "../modules/bookmarks/bookmarks.types";
import { CommentController } from "../modules/comments/comments.controller";
import { createCommentRouter } from "../modules/comments/comments.routes";
import { CommentService } from "../modules/comments/comments.service";
import type { CommentRepository } from "../modules/comments/comments.types";
import { CommunityController } from "../modules/communities/communities.controller";
import { createCommunityRouter } from "../modules/communities/communities.routes";
import { CommunityService } from "../modules/communities/communities.service";
import type { CommunityRepository } from "../modules/communities/communities.types";
import { CompanyController } from "../modules/companies/companies.controller";
import { createCompanyRouter } from "../modules/companies/companies.routes";
import { CompanyService } from "../modules/companies/companies.service";
import type { CompanyRepository } from "../modules/companies/companies.types";
import { ConnectionController } from "../modules/connections/connections.controller";
import { createConnectionRouter } from "../modules/connections/connections.routes";
import { ConnectionService } from "../modules/connections/connections.service";
import type { ConnectionRepository } from "../modules/connections/connections.types";
import { CourseController } from "../modules/courses/courses.controller";
import { createCourseRouter } from "../modules/courses/courses.routes";
import { CourseService } from "../modules/courses/courses.service";
import type { CourseRepository } from "../modules/courses/courses.types";
import { EventController } from "../modules/events/events.controller";
import { createEventRouter } from "../modules/events/events.routes";
import { EventService } from "../modules/events/events.service";
import type { EventRepository } from "../modules/events/events.types";
import { JobController } from "../modules/jobs/jobs.controller";
import { createJobRouter } from "../modules/jobs/jobs.routes";
import { JobService } from "../modules/jobs/jobs.service";
import type { JobRepository } from "../modules/jobs/jobs.types";
import { MessagingController } from "../modules/messaging/messaging.controller";
import { createMessagingRouter } from "../modules/messaging/messaging.routes";
import { MessagingService } from "../modules/messaging/messaging.service";
import type { MessagingRepository } from "../modules/messaging/messaging.types";
import { ModerationController } from "../modules/moderation/moderation.controller";
import { createModerationRouter } from "../modules/moderation/moderation.routes";
import { ModerationService } from "../modules/moderation/moderation.service";
import type { ModerationRepository } from "../modules/moderation/moderation.types";
import { NotificationController } from "../modules/notifications/notifications.controller";
import { createNotificationRouter } from "../modules/notifications/notifications.routes";
import { NotificationService } from "../modules/notifications/notifications.service";
import type { NotificationRepository } from "../modules/notifications/notifications.types";
import { PostController } from "../modules/posts/posts.controller";
import { createPostRouter } from "../modules/posts/posts.routes";
import { PostService } from "../modules/posts/posts.service";
import type { PostRepository } from "../modules/posts/posts.types";
import { ProfileController } from "../modules/profiles/profiles.controller";
import { createProfileRouter } from "../modules/profiles/profiles.routes";
import { ProfileService } from "../modules/profiles/profiles.service";
import type { ProfileRepository } from "../modules/profiles/profiles.types";
import { ProjectController } from "../modules/projects/projects.controller";
import { createProjectRouter } from "../modules/projects/projects.routes";
import { ProjectService } from "../modules/projects/projects.service";
import type { ProjectRepository } from "../modules/projects/projects.types";
import { ReactionController } from "../modules/reactions/reactions.controller";
import { createReactionRouter } from "../modules/reactions/reactions.routes";
import { ReactionService } from "../modules/reactions/reactions.service";
import type { ReactionRepository } from "../modules/reactions/reactions.types";
import { SearchController } from "../modules/search/search.controller";
import { createSearchRouter } from "../modules/search/search.routes";
import { SearchService } from "../modules/search/search.service";
import type { SearchRepository } from "../modules/search/search.types";
import { UploadController } from "../modules/uploads/uploads.controller";
import { createUploadRouter } from "../modules/uploads/uploads.routes";
import { UploadService } from "../modules/uploads/uploads.service";
import type { UploadRepository } from "../modules/uploads/uploads.types";

export interface ApiRouterDeps {
  auth: AuthMiddlewares;
  rateLimit: {
    windowMs: number;
    maxRead: number;
    maxWrite: number;
    maxStrict: number;
  };
  s3Client: S3StorageClient;
  emailDispatcher?: EmailDispatcher;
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

export function createApiV1Router(deps: ApiRouterDeps): Router {
  const router = Router();

  const readLimiter = createRateLimiter({
    windowMs: deps.rateLimit.windowMs,
    max: deps.rateLimit.maxRead,
    keyPrefix: "read",
  });
  const writeLimiter = createRateLimiter({
    windowMs: deps.rateLimit.windowMs,
    max: deps.rateLimit.maxWrite,
    keyPrefix: "write",
  });
  const strictLimiter = createRateLimiter({
    windowMs: deps.rateLimit.windowMs,
    max: deps.rateLimit.maxStrict,
    keyPrefix: "strict",
  });
  const conversationMessageLimiter = createRateLimiter({
    windowMs: deps.rateLimit.windowMs,
    max: Math.max(1, Math.min(deps.rateLimit.maxStrict, deps.rateLimit.maxWrite)),
    keyPrefix: "msg-conv",
    keyFn: (req) => {
      const actor = req.authUser?.id ?? req.ip ?? "anonymous";
      const conversationId =
        typeof req.params.conversationId === "string" ? req.params.conversationId : "unknown";
      return `${actor}:${conversationId}`;
    },
  });

  const signedUrlResolver = new SignedUrlResolver(deps.s3Client);
  const notificationService = new NotificationService(
    deps.repositories.notifications,
    deps.repositories.profiles,
    deps.emailDispatcher,
  );
  const profileService = new ProfileService(deps.repositories.profiles, signedUrlResolver);
  const postService = new PostService(
    deps.repositories.posts,
    deps.repositories.profiles,
    signedUrlResolver,
  );
  const reactionService = new ReactionService(
    deps.repositories.reactions,
    postService,
    deps.repositories.profiles,
    notificationService,
  );
  const commentService = new CommentService(
    deps.repositories.comments,
    postService,
    deps.repositories.profiles,
    notificationService,
  );
  const connectionService = new ConnectionService(
    deps.repositories.connections,
    deps.repositories.profiles,
    notificationService,
  );
  const companyService = new CompanyService(
    deps.repositories.companies,
    deps.repositories.profiles,
  );
  const jobService = new JobService(
    deps.repositories.jobs,
    deps.repositories.companies,
  );
  const applicationService = new ApplicationService(
    deps.repositories.applications,
    deps.repositories.jobs,
    deps.repositories.companies,
    deps.repositories.profiles,
    notificationService,
    deps.s3Client,
  );
  const messagingService = new MessagingService(
    deps.repositories.messaging,
    deps.repositories.profiles,
    notificationService,
  );
  const uploadService = new UploadService(
    deps.repositories.uploads,
    deps.repositories.profiles,
    deps.s3Client,
  );
  const eventService = new EventService(
    deps.repositories.events,
    deps.repositories.profiles,
  );
  const courseService = new CourseService(
    deps.repositories.courses,
    deps.repositories.profiles,
  );
  const moderationService = new ModerationService(
    deps.repositories.moderation,
    deps.repositories.profiles,
  );

  const profileController = new ProfileController(profileService, postService);
  const postController = new PostController(postService);
  const reactionController = new ReactionController(reactionService);
  const commentController = new CommentController(commentService);
  const connectionController = new ConnectionController(connectionService);
  const companyController = new CompanyController(companyService);
  const jobController = new JobController(jobService);
  const applicationController = new ApplicationController(applicationService);
  const notificationController = new NotificationController(notificationService);
  const messagingController = new MessagingController(messagingService);
  const uploadController = new UploadController(uploadService);
  const eventController = new EventController(eventService);
  const courseController = new CourseController(courseService);
  const moderationController = new ModerationController(moderationService);

  router.get("/", (_req, res) => {
    res.status(200).json({
      service: "rafter-backend",
      version: "v1",
      status: "ok",
    });
  });

  router.use(
    createProfileRouter({
      controller: profileController,
      auth: deps.auth,
      readLimiter,
      writeLimiter,
      strictLimiter,
    }),
  );

  router.use(
    createPostRouter({
      controller: postController,
      auth: deps.auth,
      readLimiter,
      writeLimiter,
    }),
  );

  router.use(
    createReactionRouter({
      controller: reactionController,
      auth: deps.auth,
      readLimiter,
      writeLimiter,
    }),
  );

  router.use(
    createCommentRouter({
      controller: commentController,
      auth: deps.auth,
      readLimiter,
      writeLimiter,
    }),
  );

  router.use(
    createConnectionRouter({
      controller: connectionController,
      auth: deps.auth,
      readLimiter,
      writeLimiter,
    }),
  );

  router.use(
    createCompanyRouter({
      controller: companyController,
      auth: deps.auth,
      readLimiter,
      writeLimiter,
    }),
  );

  router.use(
    createJobRouter({
      controller: jobController,
      auth: deps.auth,
      readLimiter,
      writeLimiter,
    }),
  );

  router.use(
    createApplicationRouter({
      controller: applicationController,
      auth: deps.auth,
      readLimiter,
      writeLimiter,
    }),
  );

  router.use(
    createNotificationRouter({
      controller: notificationController,
      auth: deps.auth,
      readLimiter,
      writeLimiter,
    }),
  );

  router.use(
    createMessagingRouter({
      controller: messagingController,
      auth: deps.auth,
      readLimiter,
      writeLimiter,
      strictLimiter,
      conversationMessageLimiter,
    }),
  );

  router.use(
    createUploadRouter({
      controller: uploadController,
      auth: deps.auth,
      readLimiter,
      writeLimiter,
      strictLimiter,
    }),
  );

  router.use(
    createEventRouter({
      controller: eventController,
      auth: deps.auth,
      readLimiter,
      writeLimiter,
    }),
  );

  router.use(
    createCourseRouter({
      controller: courseController,
      auth: deps.auth,
      readLimiter,
      writeLimiter,
    }),
  );

  router.use(
    createModerationRouter({
      controller: moderationController,
      auth: deps.auth,
      readLimiter,
      writeLimiter,
      strictLimiter,
    }),
  );

  if (deps.repositories.bookmarks) {
    const bookmarkService = new BookmarkService(
      deps.repositories.bookmarks,
      deps.repositories.profiles,
    );
    router.use(
      createBookmarkRouter({
        controller: new BookmarkController(bookmarkService),
        auth: deps.auth,
        readLimiter,
        writeLimiter,
      }),
    );
  }

  if (deps.repositories.communities) {
    const communityService = new CommunityService(
      deps.repositories.communities,
      deps.repositories.profiles,
      signedUrlResolver,
    );
    router.use(
      createCommunityRouter({
        controller: new CommunityController(communityService, postService),
        auth: deps.auth,
        readLimiter,
        writeLimiter,
      }),
    );
  }

  if (deps.repositories.projects) {
    const projectService = new ProjectService(
      deps.repositories.projects,
      deps.repositories.profiles,
    );
    router.use(
      createProjectRouter({
        controller: new ProjectController(projectService),
        auth: deps.auth,
        readLimiter,
        writeLimiter,
      }),
    );
  }

  if (deps.repositories.search) {
    const searchService = new SearchService(
      deps.repositories.search,
      deps.repositories.profiles,
    );
    router.use(
      createSearchRouter({
        controller: new SearchController(searchService),
        auth: deps.auth,
        readLimiter,
      }),
    );
  }

  return router;
}
