export type ErrorCode =
  | "VALIDATION_ERROR"
  | "BAD_REQUEST"
  | "PAYLOAD_TOO_LARGE"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "RATE_LIMITED"
  | "SERVICE_UNAVAILABLE"
  | "INTERNAL_ERROR";

export interface ErrorFieldDetail {
  field: string;
  message: string;
}

/**
 * Domain/HTTP error representing a controlled API failure response.
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: ErrorCode;
  public readonly details?: ErrorFieldDetail[];

  constructor(
    statusCode: number,
    code: ErrorCode,
    message: string,
    details?: ErrorFieldDetail[],
  ) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export const Errors = {
  validation(message = "Request validation failed", details?: ErrorFieldDetail[]): AppError {
    return new AppError(400, "VALIDATION_ERROR", message, details);
  },
  badRequest(message: string): AppError {
    return new AppError(400, "BAD_REQUEST", message);
  },
  payloadTooLarge(message = "Request body exceeds size limit"): AppError {
    return new AppError(413, "PAYLOAD_TOO_LARGE", message);
  },
  unauthorized(message = "Authentication required"): AppError {
    return new AppError(401, "UNAUTHORIZED", message);
  },
  forbidden(message = "You do not have permission to perform this action"): AppError {
    return new AppError(403, "FORBIDDEN", message);
  },
  notFound(message = "Resource not found"): AppError {
    return new AppError(404, "NOT_FOUND", message);
  },
  conflict(message = "Resource conflict"): AppError {
    return new AppError(409, "CONFLICT", message);
  },
  rateLimited(message = "Too many requests; please try again later"): AppError {
    return new AppError(429, "RATE_LIMITED", message);
  },
  serviceUnavailable(message = "Service temporarily unavailable"): AppError {
    return new AppError(503, "SERVICE_UNAVAILABLE", message);
  },
  internal(message = "An unexpected internal error occurred"): AppError {
    return new AppError(500, "INTERNAL_ERROR", message);
  },
};
