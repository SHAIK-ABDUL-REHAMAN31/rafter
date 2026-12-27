import { Router, type RequestHandler } from "express";
import type { AuthMiddlewares } from "../../middleware/auth.middleware";
import { validateRequest } from "../../middleware/validate.middleware";
import { asyncHandler } from "../../utils/async-handler";
import { paginationQuerySchema } from "../../utils/pagination";
import type { CommentController } from "./comments.controller";
import {
  commentIdParamSchema,
  commentPostParamSchema,
  createCommentSchema,
  updateCommentSchema,
} from "./comments.schemas";

export interface CommentRouterDeps {
  controller: CommentController;
  auth: AuthMiddlewares;
  readLimiter: RequestHandler;
  writeLimiter: RequestHandler;
}

export function createCommentRouter(deps: CommentRouterDeps): Router {
  const router = Router();

  router.get(
    "/posts/:postId/comments",
    deps.auth.optionalAuth,
    deps.readLimiter,
    validateRequest({
      params: commentPostParamSchema,
      query: paginationQuerySchema,
    }),
    asyncHandler(deps.controller.listComments),
  );

  router.post(
    "/posts/:postId/comments",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({
      params: commentPostParamSchema,
      body: createCommentSchema,
    }),
    asyncHandler(deps.controller.createComment),
  );

  router.patch(
    "/comments/:commentId",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({
      params: commentIdParamSchema,
      body: updateCommentSchema,
    }),
    asyncHandler(deps.controller.updateComment),
  );

  router.delete(
    "/comments/:commentId",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({ params: commentIdParamSchema }),
    asyncHandler(deps.controller.deleteComment),
  );

  return router;
}
