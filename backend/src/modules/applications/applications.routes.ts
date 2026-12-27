import { Router, type RequestHandler } from "express";
import type { AuthMiddlewares } from "../../middleware/auth.middleware";
import { validateRequest } from "../../middleware/validate.middleware";
import { asyncHandler } from "../../utils/async-handler";
import { paginationQuerySchema } from "../../utils/pagination";
import type { ApplicationController } from "./applications.controller";
import {
  applicationIdParamSchema,
  applicationJobParamSchema,
  createApplicationSchema,
  updateApplicationStatusSchema,
} from "./applications.schemas";

export interface ApplicationRouterDeps {
  controller: ApplicationController;
  auth: AuthMiddlewares;
  readLimiter: RequestHandler;
  writeLimiter: RequestHandler;
}

export function createApplicationRouter(deps: ApplicationRouterDeps): Router {
  const router = Router();

  router.post(
    "/jobs/:jobId/applications",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({
      params: applicationJobParamSchema,
      body: createApplicationSchema,
    }),
    asyncHandler(deps.controller.apply),
  );

  router.get(
    "/me/applications",
    deps.auth.requireAuth,
    deps.readLimiter,
    validateRequest({ query: paginationQuerySchema }),
    asyncHandler(deps.controller.listMine),
  );

  router.get(
    "/jobs/:jobId/applications",
    deps.auth.requireAuth,
    deps.readLimiter,
    validateRequest({
      params: applicationJobParamSchema,
      query: paginationQuerySchema,
    }),
    asyncHandler(deps.controller.listForJob),
  );

  router.patch(
    "/applications/:applicationId/status",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({
      params: applicationIdParamSchema,
      body: updateApplicationStatusSchema,
    }),
    asyncHandler(deps.controller.updateStatus),
  );

  router.get(
    "/applications/:applicationId/resume",
    deps.auth.requireAuth,
    deps.readLimiter,
    validateRequest({ params: applicationIdParamSchema }),
    asyncHandler(deps.controller.getResumeUrl),
  );

  return router;
}
