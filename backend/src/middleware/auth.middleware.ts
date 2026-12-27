import type { UserRole } from "@prisma/client";
import type { NextFunction, Request, RequestHandler, Response } from "express";
import type { JwtVerifier } from "../integrations/supabase/jwt-verifier";
import { Errors } from "../utils/errors";

export interface AuthRoleLookup {
  findRoleAndStatusById(userId: string): Promise<{ role: UserRole; isActive: boolean } | null>;
}

function extractBearerToken(req: Request): string | null {
  if (typeof req.query.token === "string" || typeof req.query.access_token === "string") {
    throw Errors.unauthorized("Tokens in query strings are not permitted");
  }

  const header = req.header("authorization");
  if (!header) {
    return null;
  }

  const parts = header.trim().split(/\s+/);
  if (parts.length !== 2 || parts[0]?.toLowerCase() !== "bearer" || !parts[1]) {
    throw Errors.unauthorized("Malformed Authorization header");
  }

  return parts[1];
}

export interface AuthMiddlewares {
  requireAuth: RequestHandler;
  optionalAuth: RequestHandler;
}

/**
 * Builds requireAuth and optionalAuth middlewares backed by verified Supabase JWTs and server roles.
 */
export function createAuthMiddleware(
  verifier: JwtVerifier,
  roleLookup: AuthRoleLookup,
): AuthMiddlewares {
  async function authenticate(req: Request, required: boolean): Promise<void> {
    const token = extractBearerToken(req);
    if (!token) {
      if (required) {
        throw Errors.unauthorized("Missing Bearer access token");
      }
      return;
    }

    const identity = await verifier.verifyAccessToken(token);
    const record = await roleLookup.findRoleAndStatusById(identity.userId);

    if (record && !record.isActive) {
      throw Errors.forbidden("Account is deactivated");
    }

    req.authUser = {
      id: identity.userId,
      email: identity.email,
      role: record?.role ?? "USER",
    };
  }

  return {
    requireAuth: (req: Request, _res: Response, next: NextFunction) => {
      authenticate(req, true).then(() => next()).catch(next);
    },
    optionalAuth: (req: Request, _res: Response, next: NextFunction) => {
      authenticate(req, false).then(() => next()).catch(next);
    },
  };
}
