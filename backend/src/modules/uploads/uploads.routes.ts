import { Router, type RequestHandler } from "express";
import type { AuthMiddlewares } from "../../middleware/auth.middleware";
import { validateRequest } from "../../middleware/validate.middleware";
import { asyncHandler } from "../../utils/async-handler";
import type { UploadController } from "./uploads.controller";
import {
  completeUploadSchema,
  presignUploadSchema,
  uploadIdParamSchema,
} from "./uploads.schemas";

export interface UploadRouterDeps {
  controller: UploadController;
  auth: AuthMiddlewares;
  readLimiter: RequestHandler;
  writeLimiter: RequestHandler;
  strictLimiter: RequestHandler;
}

export function createUploadRouter(deps: UploadRouterDeps): Router {
  const router = Router();

  router.post(
    "/uploads/presign",
    deps.auth.requireAuth,
    deps.strictLimiter,
    validateRequest({ body: presignUploadSchema }),
    asyncHandler(deps.controller.presign),
  );

  router.post(
    "/uploads/complete",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({ body: completeUploadSchema }),
    asyncHandler(deps.controller.complete),
  );

  router.get(
    "/uploads/:uploadId/download-url",
    deps.auth.requireAuth,
    deps.readLimiter,
    validateRequest({ params: uploadIdParamSchema }),
    asyncHandler(deps.controller.getDownloadUrl),
  );

  router.delete(
    "/uploads/:uploadId",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({ params: uploadIdParamSchema }),
    asyncHandler(deps.controller.deleteUpload),
  );

  return router;
}
