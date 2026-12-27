import { Router, type RequestHandler } from "express";
import type { AuthMiddlewares } from "../../middleware/auth.middleware";
import { validateRequest } from "../../middleware/validate.middleware";
import { asyncHandler } from "../../utils/async-handler";
import type { ReactionController } from "./reactions.controller";
import {
  reactionPostParamSchema,
  upsertReactionSchema,
} from "./reactions.schemas";

export interface ReactionRouterDeps {
  controller: ReactionController;
  auth: AuthMiddlewares;
  readLimiter: RequestHandler;
  writeLimiter: RequestHandler;
}

export function createReactionRouter(deps: ReactionRouterDeps): Router {
  const router = Router();

  router.get(
    "/posts/:postId/reactions",
    deps.auth.optionalAuth,
    deps.readLimiter,
    validateRequest({ params: reactionPostParamSchema }),
    asyncHandler(deps.controller.getReactions),
  );

  router.put(
    "/posts/:postId/reaction",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({
      params: reactionPostParamSchema,
      body: upsertReactionSchema,
    }),
    asyncHandler(deps.controller.putReaction),
  );

  router.delete(
    "/posts/:postId/reaction",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({ params: reactionPostParamSchema }),
    asyncHandler(deps.controller.deleteReaction),
  );

  return router;
}
