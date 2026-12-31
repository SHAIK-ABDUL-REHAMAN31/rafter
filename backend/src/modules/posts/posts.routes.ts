import { Router, type RequestHandler } from "express";
import type { AuthMiddlewares } from "../../middleware/auth.middleware";
import { validateRequest } from "../../middleware/validate.middleware";
import { asyncHandler } from "../../utils/async-handler";
import { paginationQuerySchema } from "../../utils/pagination";
import type { PostController } from "./posts.controller";
import {
  createPostSchema,
  postIdParamSchema,
  updatePostSchema,
  votePollSchema,
} from "./posts.schemas";

export interface PostRouterDeps {
  controller: PostController;
  auth: AuthMiddlewares;
  readLimiter: RequestHandler;
  writeLimiter: RequestHandler;
}

export function createPostRouter(deps: PostRouterDeps): Router {
  const router = Router();

  router.get(
    "/feed",
    deps.auth.requireAuth,
    deps.readLimiter,
    validateRequest({ query: paginationQuerySchema }),
    asyncHandler(deps.controller.getFeed),
  );

  router.post(
    "/posts",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({ body: createPostSchema }),
    asyncHandler(deps.controller.createPost),
  );

  router.get(
    "/posts/:postId",
    deps.auth.optionalAuth,
    deps.readLimiter,
    validateRequest({ params: postIdParamSchema }),
    asyncHandler(deps.controller.getPost),
  );

  router.patch(
    "/posts/:postId",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({ params: postIdParamSchema, body: updatePostSchema }),
    asyncHandler(deps.controller.updatePost),
  );

  router.delete(
    "/posts/:postId",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({ params: postIdParamSchema }),
    asyncHandler(deps.controller.deletePost),
  );

  router.put(
    "/posts/:postId/poll/vote",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({ params: postIdParamSchema, body: votePollSchema }),
    asyncHandler(deps.controller.votePoll),
  );

  return router;
}
