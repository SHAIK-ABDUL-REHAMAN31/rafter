import pino, { type Logger } from "pino";
import pinoHttp from "pino-http";
import type { IncomingMessage, ServerResponse } from "node:http";

const REDACTED_PATHS = [
  "req.headers.authorization",
  "req.headers.cookie",
  'req.headers["x-api-key"]',
  'res.headers["set-cookie"]',
  "*.password",
  "*.token",
  "*.accessToken",
  "*.refreshToken",
  "*.otp",
  "*.secret",
  "*.signedUrl",
  "*.serviceRoleKey",
];

/**
 * Creates a structured JSON logger with automatic credential redaction.
 */
export function createLogger(level: string): Logger {
  return pino({
    level,
    base: { service: "rafter-backend" },
    timestamp: pino.stdTimeFunctions.isoTime,
    redact: {
      paths: REDACTED_PATHS,
      censor: "[REDACTED]",
    },
  });
}

/**
 * Creates HTTP request/response structured logging middleware.
 */
export function createHttpLogger(logger: Logger) {
  return pinoHttp({
    logger,
    genReqId: (req: IncomingMessage) => {
      const requestWithId = req as IncomingMessage & { requestId?: string };
      return requestWithId.requestId ?? "unknown";
    },
    customLogLevel: (_req: IncomingMessage, res: ServerResponse, err?: Error) => {
      if (err || res.statusCode >= 500) return "error";
      if (res.statusCode >= 400) return "warn";
      return "info";
    },
    serializers: {
      req(req: IncomingMessage) {
        const expressReq = req as IncomingMessage & {
          requestId?: string;
          authUser?: { id: string };
        };
        return {
          id: expressReq.requestId,
          method: req.method,
          url: req.url?.split("?")[0],
          userId: expressReq.authUser?.id,
        };
      },
      res(res: ServerResponse) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  });
}
