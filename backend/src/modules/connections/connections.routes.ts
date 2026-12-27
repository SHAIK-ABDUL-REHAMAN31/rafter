import { Router, type RequestHandler } from "express";
import type { AuthMiddlewares } from "../../middleware/auth.middleware";
import { validateRequest } from "../../middleware/validate.middleware";
import { asyncHandler } from "../../utils/async-handler";
import { paginationQuerySchema } from "../../utils/pagination";
import type { ConnectionController } from "./connections.controller";
import {
  connectionRequestIdParamSchema,
  connectionUserIdParamSchema,
  createConnectionRequestSchema,
} from "./connections.schemas";

export interface ConnectionRouterDeps {
  controller: ConnectionController;
  auth: AuthMiddlewares;
  readLimiter: RequestHandler;
  writeLimiter: RequestHandler;
}

export function createConnectionRouter(deps: ConnectionRouterDeps): Router {
  const router = Router();

  router.post(
    "/connections/requests",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({ body: createConnectionRequestSchema }),
    asyncHandler(deps.controller.sendRequest),
  );

  router.get(
    "/connections/requests/incoming",
    deps.auth.requireAuth,
    deps.readLimiter,
    validateRequest({ query: paginationQuerySchema }),
    asyncHandler(deps.controller.listIncoming),
  );

  router.get(
    "/connections/requests/outgoing",
    deps.auth.requireAuth,
    deps.readLimiter,
    validateRequest({ query: paginationQuerySchema }),
    asyncHandler(deps.controller.listOutgoing),
  );

  router.post(
    "/connections/requests/:requestId/accept",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({ params: connectionRequestIdParamSchema }),
    asyncHandler(deps.controller.acceptRequest),
  );

  router.post(
    "/connections/requests/:requestId/reject",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({ params: connectionRequestIdParamSchema }),
    asyncHandler(deps.controller.rejectRequest),
  );

  router.delete(
    "/connections/:userId",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({ params: connectionUserIdParamSchema }),
    asyncHandler(deps.controller.disconnect),
  );

  router.get(
    "/connections",
    deps.auth.requireAuth,
    deps.readLimiter,
    validateRequest({ query: paginationQuerySchema }),
    asyncHandler(deps.controller.listConnections),
  );

  return router;
}
