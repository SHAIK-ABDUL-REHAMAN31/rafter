import { Router, type RequestHandler } from "express";
import type { AuthMiddlewares } from "../../middleware/auth.middleware";
import { validateRequest } from "../../middleware/validate.middleware";
import { asyncHandler } from "../../utils/async-handler";
import { paginationQuerySchema } from "../../utils/pagination";
import type { ProfileController } from "./profiles.controller";
import {
  checkUsernameQuerySchema,
  profileIdentifierParamSchema,
  suggestionsQuerySchema,
  updateProfileSchema,
  updateSettingsSchema,
} from "./profiles.schemas";

export interface ProfileRouterDeps {
  controller: ProfileController;
  auth: AuthMiddlewares;
  readLimiter: RequestHandler;
  writeLimiter: RequestHandler;
  strictLimiter: RequestHandler;
}

export function createProfileRouter(deps: ProfileRouterDeps): Router {
  const router = Router();

  router.get(
    "/me",
    deps.auth.requireAuth,
    deps.readLimiter,
    asyncHandler(deps.controller.getMe),
  );

  router.patch(
    "/me",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({ body: updateProfileSchema }),
    asyncHandler(deps.controller.updateMe),
  );

  router.patch(
    "/me/settings",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({ body: updateSettingsSchema }),
    asyncHandler(deps.controller.updateMySettings),
  );

  router.get(
    "/profiles/suggestions",
    deps.auth.optionalAuth,
    deps.readLimiter,
    validateRequest({ query: suggestionsQuerySchema }),
    asyncHandler(deps.controller.getSuggestions),
  );

  router.get(
    "/profiles/check-username",
    deps.auth.optionalAuth,
    deps.strictLimiter,
    validateRequest({ query: checkUsernameQuerySchema }),
    asyncHandler(deps.controller.checkUsername),
  );

  router.get(
    "/profiles/:username",
    deps.auth.optionalAuth,
    deps.readLimiter,
    validateRequest({ params: profileIdentifierParamSchema }),
    asyncHandler(deps.controller.getPublicProfile),
  );

  router.get(
    "/profiles/:username/posts",
    deps.auth.optionalAuth,
    deps.readLimiter,
    validateRequest({
      params: profileIdentifierParamSchema,
      query: paginationQuerySchema,
    }),
    asyncHandler(deps.controller.getProfilePosts),
  );

  return router;
}
