import { Prisma } from "@prisma/client";
import type { NextFunction, Request, Response } from "express";
import type { Logger } from "pino";
import { AppError, Errors } from "../utils/errors";

interface BodyParserError extends Error {
  status?: number;
  type?: string;
}

/**
 * Handles unmatched routes with a consistent JSON 404 response.
 */
export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(Errors.notFound(`Route ${req.method} ${req.path} not found`));
}

/**
 * Central Express error handler returning uniform JSON envelopes and hiding internals in production.
 */
export function createErrorMiddleware(isProduction: boolean, logger: Logger) {
  return (err: unknown, req: Request, res: Response, _next: NextFunction): void => {
    const requestId = req.requestId ?? "unknown";
    let appError: AppError;

    if (err instanceof AppError) {
      appError = err;
    } else if (err instanceof Prisma.PrismaClientKnownRequestError) {
      if (err.code === "P2002") {
        appError = Errors.conflict("A resource with that unique value already exists");
      } else if (err.code === "P2025") {
        appError = Errors.notFound("Requested resource was not found");
      } else {
        appError = Errors.internal();
      }
    } else if (isBodyParserTooLarge(err)) {
      appError = Errors.payloadTooLarge();
    } else if (isMalformedJsonError(err)) {
      appError = Errors.badRequest("Malformed JSON request body");
    } else {
      appError = Errors.internal();
    }

    if (appError.statusCode >= 500) {
      logger.error(
        {
          requestId,
          method: req.method,
          path: req.path,
          err: isProduction
            ? { name: err instanceof Error ? err.name : "Error" }
            : err,
        },
        "Unhandled server error",
      );
    }

    res.status(appError.statusCode).json({
      error: {
        code: appError.code,
        message: appError.message,
        requestId,
        ...(appError.details ? { details: appError.details } : {}),
      },
    });
  };
}

function isBodyParserTooLarge(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const parserErr = err as BodyParserError;
  return parserErr.type === "entity.too.large" || parserErr.status === 413;
}

function isMalformedJsonError(err: unknown): boolean {
  if (!(err instanceof SyntaxError)) return false;
  const parserErr = err as BodyParserError;
  return parserErr.type === "entity.parse.failed" || parserErr.status === 400;
}
