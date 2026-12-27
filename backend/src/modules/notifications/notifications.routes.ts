import { Router, type RequestHandler } from "express";
import type { AuthMiddlewares } from "../../middleware/auth.middleware";
import { validateRequest } from "../../middleware/validate.middleware";
import { asyncHandler } from "../../utils/async-handler";
import type { NotificationController } from "./notifications.controller";
import {
  listNotificationsQuerySchema,
  notificationIdParamSchema,
} from "./notifications.schemas";

export interface NotificationRouterDeps {
  controller: NotificationController;
  auth: AuthMiddlewares;
  readLimiter: RequestHandler;
  writeLimiter: RequestHandler;
}

export function createNotificationRouter(deps: NotificationRouterDeps): Router {
  const router = Router();

  router.get(
    "/notifications",
    deps.auth.requireAuth,
    deps.readLimiter,
    validateRequest({ query: listNotificationsQuerySchema }),
    asyncHandler(deps.controller.list),
  );

  router.patch(
    "/notifications/:notificationId/read",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({ params: notificationIdParamSchema }),
    asyncHandler(deps.controller.markRead),
  );

  router.post(
    "/notifications/read-all",
    deps.auth.requireAuth,
    deps.writeLimiter,
    asyncHandler(deps.controller.markAllRead),
  );

  return router;
}
