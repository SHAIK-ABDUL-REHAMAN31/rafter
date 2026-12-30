import { Router, type RequestHandler } from "express";
import type { AuthMiddlewares } from "../../middleware/auth.middleware";
import { validateRequest } from "../../middleware/validate.middleware";
import { asyncHandler } from "../../utils/async-handler";
import type { SearchController } from "./search.controller";
import { searchQuerySchema } from "./search.schemas";

export interface SearchRouterDeps {
  controller: SearchController;
  auth: AuthMiddlewares;
  readLimiter: RequestHandler;
}

export function createSearchRouter(deps: SearchRouterDeps): Router {
  const router = Router();

  router.get(
    "/search",
    deps.auth.optionalAuth,
    deps.readLimiter,
    validateRequest({ query: searchQuerySchema }),
    asyncHandler(deps.controller.search),
  );

  return router;
}
