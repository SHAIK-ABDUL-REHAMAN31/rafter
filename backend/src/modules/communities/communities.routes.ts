import { Router, type RequestHandler } from "express";
import type { AuthMiddlewares } from "../../middleware/auth.middleware";
import { validateRequest } from "../../middleware/validate.middleware";
import { asyncHandler } from "../../utils/async-handler";
import { paginationQuerySchema } from "../../utils/pagination";
import type { CommunityController } from "./communities.controller";
import {
  communityIdentifierParamSchema,
  createCommunitySchema,
  listCommunitiesQuerySchema,
  updateCommunitySchema,
} from "./communities.schemas";

export interface CommunityRouterDeps {
  controller: CommunityController;
  auth: AuthMiddlewares;
  readLimiter: RequestHandler;
  writeLimiter: RequestHandler;
}

export function createCommunityRouter(deps: CommunityRouterDeps): Router {
  const router = Router();

  router.get(
    "/communities",
    deps.auth.optionalAuth,
    deps.readLimiter,
    validateRequest({ query: listCommunitiesQuerySchema }),
    asyncHandler(deps.controller.list),
  );

  router.post(
    "/communities",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({ body: createCommunitySchema }),
    asyncHandler(deps.controller.create),
  );

  router.get(
    "/communities/:idOrSlug",
    deps.auth.optionalAuth,
    deps.readLimiter,
    validateRequest({ params: communityIdentifierParamSchema }),
    asyncHandler(deps.controller.getOne),
  );

  router.patch(
    "/communities/:idOrSlug",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({
      params: communityIdentifierParamSchema,
      body: updateCommunitySchema,
    }),
    asyncHandler(deps.controller.update),
  );

  router.post(
    "/communities/:idOrSlug/join",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({ params: communityIdentifierParamSchema }),
    asyncHandler(deps.controller.join),
  );

  router.delete(
    "/communities/:idOrSlug/leave",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({ params: communityIdentifierParamSchema }),
    asyncHandler(deps.controller.leave),
  );

  router.get(
    "/communities/:idOrSlug/posts",
    deps.auth.optionalAuth,
    deps.readLimiter,
    validateRequest({
      params: communityIdentifierParamSchema,
      query: paginationQuerySchema,
    }),
    asyncHandler(deps.controller.listPosts),
  );

  return router;
}
