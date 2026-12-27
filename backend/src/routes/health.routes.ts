import { Router } from "express";
import { asyncHandler } from "../utils/async-handler";

export interface HealthRouterDeps {
  checkReadiness: () => Promise<boolean>;
}

export function createHealthRouter(deps: HealthRouterDeps): Router {
  const router = Router();

  router.get("/health", (_req, res) => {
    res.status(200).json({
      status: "ok",
      timestamp: new Date().toISOString(),
    });
  });

  router.get(
    "/ready",
    asyncHandler(async (_req, res) => {
      const dbOk = await deps.checkReadiness();
      if (!dbOk) {
        res.status(503).json({
          status: "unavailable",
          checks: { database: "down" },
        });
        return;
      }

      res.status(200).json({
        status: "ready",
        checks: { database: "ok" },
      });
    }),
  );

  return router;
}
