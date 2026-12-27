import { Router, type RequestHandler } from "express";
import type { AuthMiddlewares } from "../../middleware/auth.middleware";
import { validateRequest } from "../../middleware/validate.middleware";
import { asyncHandler } from "../../utils/async-handler";
import type { ModerationController } from "./moderation.controller";
import {
  blockUserParamSchema,
  createReportSchema,
  listAuditEventsQuerySchema,
  listReportsQuerySchema,
  reportIdParamSchema,
  updateReportStatusSchema,
} from "./moderation.schemas";

export interface ModerationRouterDeps {
  controller: ModerationController;
  auth: AuthMiddlewares;
  readLimiter: RequestHandler;
  writeLimiter: RequestHandler;
  strictLimiter: RequestHandler;
}

export function createModerationRouter(deps: ModerationRouterDeps): Router {
  const router = Router();

  // Blocks
  router.get(
    "/blocks",
    deps.auth.requireAuth,
    deps.readLimiter,
    asyncHandler(deps.controller.listBlocks),
  );

  router.post(
    "/blocks/:userId",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({ params: blockUserParamSchema }),
    asyncHandler(deps.controller.blockUser),
  );

  router.delete(
    "/blocks/:userId",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({ params: blockUserParamSchema }),
    asyncHandler(deps.controller.unblockUser),
  );

  // User safety reports
  router.post(
    "/reports",
    deps.auth.requireAuth,
    deps.strictLimiter,
    validateRequest({ body: createReportSchema }),
    asyncHandler(deps.controller.createReport),
  );

  // Account deactivation (soft-delete/privacy flow)
  router.post(
    "/me/deactivate",
    deps.auth.requireAuth,
    deps.strictLimiter,
    asyncHandler(deps.controller.deactivateMyAccount),
  );

  // Admin / Moderator endpoints
  router.get(
    "/admin/reports",
    deps.auth.requireAuth,
    deps.readLimiter,
    validateRequest({ query: listReportsQuerySchema }),
    asyncHandler(deps.controller.listReports),
  );

  router.patch(
    "/admin/reports/:reportId",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({
      params: reportIdParamSchema,
      body: updateReportStatusSchema,
    }),
    asyncHandler(deps.controller.updateReportStatus),
  );

  router.get(
    "/admin/audit-events",
    deps.auth.requireAuth,
    deps.readLimiter,
    validateRequest({ query: listAuditEventsQuerySchema }),
    asyncHandler(deps.controller.listAuditEvents),
  );

  return router;
}
