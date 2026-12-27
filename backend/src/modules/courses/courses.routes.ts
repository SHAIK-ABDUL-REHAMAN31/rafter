import { Router, type RequestHandler } from "express";
import type { AuthMiddlewares } from "../../middleware/auth.middleware";
import { validateRequest } from "../../middleware/validate.middleware";
import { asyncHandler } from "../../utils/async-handler";
import type { CourseController } from "./courses.controller";
import {
  courseIdParamSchema,
  createCourseSchema,
  listCoursesQuerySchema,
  updateCourseSchema,
} from "./courses.schemas";

export interface CourseRouterDeps {
  controller: CourseController;
  auth: AuthMiddlewares;
  readLimiter: RequestHandler;
  writeLimiter: RequestHandler;
}

export function createCourseRouter(deps: CourseRouterDeps): Router {
  const router = Router();

  router.post(
    "/courses",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({ body: createCourseSchema }),
    asyncHandler(deps.controller.create),
  );

  router.get(
    "/courses",
    deps.auth.optionalAuth,
    deps.readLimiter,
    validateRequest({ query: listCoursesQuerySchema }),
    asyncHandler(deps.controller.list),
  );

  router.get(
    "/courses/:courseId",
    deps.auth.optionalAuth,
    deps.readLimiter,
    validateRequest({ params: courseIdParamSchema }),
    asyncHandler(deps.controller.getOne),
  );

  router.patch(
    "/courses/:courseId",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({
      params: courseIdParamSchema,
      body: updateCourseSchema,
    }),
    asyncHandler(deps.controller.update),
  );

  router.post(
    "/courses/:courseId/publish",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({ params: courseIdParamSchema }),
    asyncHandler(deps.controller.publish),
  );

  return router;
}
