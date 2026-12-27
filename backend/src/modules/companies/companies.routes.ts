import { Router, type RequestHandler } from "express";
import type { AuthMiddlewares } from "../../middleware/auth.middleware";
import { validateRequest } from "../../middleware/validate.middleware";
import { asyncHandler } from "../../utils/async-handler";
import type { CompanyController } from "./companies.controller";
import {
  addCompanyMemberSchema,
  companyIdParamSchema,
  createCompanySchema,
  updateCompanySchema,
} from "./companies.schemas";

export interface CompanyRouterDeps {
  controller: CompanyController;
  auth: AuthMiddlewares;
  readLimiter: RequestHandler;
  writeLimiter: RequestHandler;
}

export function createCompanyRouter(deps: CompanyRouterDeps): Router {
  const router = Router();

  router.post(
    "/companies",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({ body: createCompanySchema }),
    asyncHandler(deps.controller.create),
  );

  router.get(
    "/companies/:companyId",
    deps.auth.optionalAuth,
    deps.readLimiter,
    validateRequest({ params: companyIdParamSchema }),
    asyncHandler(deps.controller.getOne),
  );

  router.patch(
    "/companies/:companyId",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({
      params: companyIdParamSchema,
      body: updateCompanySchema,
    }),
    asyncHandler(deps.controller.update),
  );

  router.post(
    "/companies/:companyId/members",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({
      params: companyIdParamSchema,
      body: addCompanyMemberSchema,
    }),
    asyncHandler(deps.controller.addMember),
  );

  return router;
}
