import type { NextFunction, Request, Response } from "express";
import { Errors } from "../utils/errors";

export interface RateLimitOptions {
  windowMs: number;
  max: number;
  keyPrefix: string;
  keyFn?: (req: Request) => string;
}

interface BucketEntry {
  count: number;
  resetAt: number;
}

/**
 * Creates an in-memory per-route-class rate limiter.
 * Suitable for single-instance deployment; replace store with Redis when horizontally scaling.
 */
export function createRateLimiter(options: RateLimitOptions) {
  const buckets = new Map<string, BucketEntry>();

  return (req: Request, res: Response, next: NextFunction): void => {
    const now = Date.now();
    const actorKey = options.keyFn
      ? options.keyFn(req)
      : (req.authUser?.id ?? req.ip ?? "anonymous");
    const key = `${options.keyPrefix}:${actorKey}`;

    const existing = buckets.get(key);
    let entry: BucketEntry;

    if (!existing || existing.resetAt <= now) {
      entry = { count: 1, resetAt: now + options.windowMs };
      buckets.set(key, entry);
    } else {
      entry = existing;
      entry.count += 1;
    }

    // Periodically prune expired buckets to bound memory in long-lived processes.
    if (buckets.size > 5000) {
      for (const [bucketKey, bucketValue] of buckets) {
        if (bucketValue.resetAt <= now) {
          buckets.delete(bucketKey);
        }
      }
    }

    const remaining = Math.max(0, options.max - entry.count);
    const resetSeconds = Math.ceil((entry.resetAt - now) / 1000);

    res.setHeader("X-RateLimit-Limit", String(options.max));
    res.setHeader("X-RateLimit-Remaining", String(remaining));
    res.setHeader("X-RateLimit-Reset", String(Math.max(1, resetSeconds)));

    if (entry.count > options.max) {
      res.setHeader("Retry-After", String(Math.max(1, resetSeconds)));
      next(Errors.rateLimited());
      return;
    }

    next();
  };
}
