import { Router, type RequestHandler } from "express";
import type { AuthMiddlewares } from "../../middleware/auth.middleware";
import { validateRequest } from "../../middleware/validate.middleware";
import { asyncHandler } from "../../utils/async-handler";
import type { JobController } from "./jobs.controller";
import {
  createJobSchema,
  jobIdParamSchema,
  listJobsQuerySchema,
  reportJobSchema,
  updateJobSchema,
} from "./jobs.schemas";

export interface JobRouterDeps {
  controller: JobController;
  auth: AuthMiddlewares;
  readLimiter: RequestHandler;
  writeLimiter: RequestHandler;
}

export function createJobRouter(deps: JobRouterDeps): Router {
  const router = Router();

  router.post(
    "/jobs",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({ body: createJobSchema }),
    asyncHandler(deps.controller.create),
  );

  router.get(
    "/jobs",
    deps.auth.optionalAuth,
    deps.readLimiter,
    validateRequest({ query: listJobsQuerySchema }),
    asyncHandler(deps.controller.list),
  );

  router.get(
    "/jobs/:jobId",
    deps.auth.optionalAuth,
    deps.readLimiter,
    validateRequest({ params: jobIdParamSchema }),
    asyncHandler(deps.controller.getOne),
  );

  router.patch(
    "/jobs/:jobId",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({
      params: jobIdParamSchema,
      body: updateJobSchema,
    }),
    asyncHandler(deps.controller.update),
  );

  router.post(
    "/jobs/:jobId/publish",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({ params: jobIdParamSchema }),
    asyncHandler(deps.controller.publish),
  );

  router.post(
    "/jobs/:jobId/close",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({ params: jobIdParamSchema }),
    asyncHandler(deps.controller.close),
  );

  router.post(
    "/jobs/:jobId/report",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({
      params: jobIdParamSchema,
      body: reportJobSchema,
    }),
    asyncHandler(deps.controller.report),
  );

  return router;
}
