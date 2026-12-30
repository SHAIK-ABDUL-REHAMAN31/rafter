import { Router, type RequestHandler } from "express";
import type { AuthMiddlewares } from "../../middleware/auth.middleware";
import { validateRequest } from "../../middleware/validate.middleware";
import { asyncHandler } from "../../utils/async-handler";
import type { BookmarkController } from "./bookmarks.controller";
import {
  bookmarkParamsSchema,
  listBookmarksQuerySchema,
  upsertBookmarkSchema,
} from "./bookmarks.schemas";

export interface BookmarkRouterDeps {
  controller: BookmarkController;
  auth: AuthMiddlewares;
  readLimiter: RequestHandler;
  writeLimiter: RequestHandler;
}

export function createBookmarkRouter(deps: BookmarkRouterDeps): Router {
  const router = Router();

  router.get(
    "/bookmarks",
    deps.auth.requireAuth,
    deps.readLimiter,
    validateRequest({ query: listBookmarksQuerySchema }),
    asyncHandler(deps.controller.list),
  );

  router.put(
    "/bookmarks",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({ body: upsertBookmarkSchema }),
    asyncHandler(deps.controller.save),
  );

  router.delete(
    "/bookmarks/:entityType/:entityId",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({ params: bookmarkParamsSchema }),
    asyncHandler(deps.controller.remove),
  );

  return router;
}
