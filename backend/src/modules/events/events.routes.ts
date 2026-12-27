import { Router, type RequestHandler } from "express";
import type { AuthMiddlewares } from "../../middleware/auth.middleware";
import { validateRequest } from "../../middleware/validate.middleware";
import { asyncHandler } from "../../utils/async-handler";
import type { EventController } from "./events.controller";
import {
  createEventSchema,
  eventIdParamSchema,
  listEventsQuerySchema,
  updateEventSchema,
} from "./events.schemas";

export interface EventRouterDeps {
  controller: EventController;
  auth: AuthMiddlewares;
  readLimiter: RequestHandler;
  writeLimiter: RequestHandler;
}

export function createEventRouter(deps: EventRouterDeps): Router {
  const router = Router();

  router.post(
    "/events",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({ body: createEventSchema }),
    asyncHandler(deps.controller.create),
  );

  router.get(
    "/events",
    deps.auth.optionalAuth,
    deps.readLimiter,
    validateRequest({ query: listEventsQuerySchema }),
    asyncHandler(deps.controller.list),
  );

  router.get(
    "/events/:eventId",
    deps.auth.optionalAuth,
    deps.readLimiter,
    validateRequest({ params: eventIdParamSchema }),
    asyncHandler(deps.controller.getOne),
  );

  router.patch(
    "/events/:eventId",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({
      params: eventIdParamSchema,
      body: updateEventSchema,
    }),
    asyncHandler(deps.controller.update),
  );

  router.post(
    "/events/:eventId/publish",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({ params: eventIdParamSchema }),
    asyncHandler(deps.controller.publish),
  );

  router.post(
    "/events/:eventId/registrations",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({ params: eventIdParamSchema }),
    asyncHandler(deps.controller.register),
  );

  router.delete(
    "/events/:eventId/registrations",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({ params: eventIdParamSchema }),
    asyncHandler(deps.controller.cancelRegistration),
  );

  return router;
}
