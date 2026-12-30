import { Router, type RequestHandler } from "express";
import type { AuthMiddlewares } from "../../middleware/auth.middleware";
import { validateRequest } from "../../middleware/validate.middleware";
import { asyncHandler } from "../../utils/async-handler";
import type { ProjectController } from "./projects.controller";
import {
  createProjectSchema,
  listProjectsQuerySchema,
  projectIdentifierParamSchema,
  projectMemberParamSchema,
  updateProjectMemberSchema,
  updateProjectSchema,
} from "./projects.schemas";

export interface ProjectRouterDeps {
  controller: ProjectController;
  auth: AuthMiddlewares;
  readLimiter: RequestHandler;
  writeLimiter: RequestHandler;
}

export function createProjectRouter(deps: ProjectRouterDeps): Router {
  const router = Router();

  router.get(
    "/projects",
    deps.auth.optionalAuth,
    deps.readLimiter,
    validateRequest({ query: listProjectsQuerySchema }),
    asyncHandler(deps.controller.list),
  );

  router.post(
    "/projects",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({ body: createProjectSchema }),
    asyncHandler(deps.controller.create),
  );

  router.get(
    "/projects/:idOrSlug",
    deps.auth.optionalAuth,
    deps.readLimiter,
    validateRequest({ params: projectIdentifierParamSchema }),
    asyncHandler(deps.controller.getOne),
  );

  router.patch(
    "/projects/:idOrSlug",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({
      params: projectIdentifierParamSchema,
      body: updateProjectSchema,
    }),
    asyncHandler(deps.controller.update),
  );

  router.post(
    "/projects/:idOrSlug/request-join",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({ params: projectIdentifierParamSchema }),
    asyncHandler(deps.controller.requestJoin),
  );

  router.patch(
    "/projects/:idOrSlug/members/:userId",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({
      params: projectMemberParamSchema,
      body: updateProjectMemberSchema,
    }),
    asyncHandler(deps.controller.respondMember),
  );

  return router;
}
