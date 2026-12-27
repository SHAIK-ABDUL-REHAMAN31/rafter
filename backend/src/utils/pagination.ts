import { z } from "zod";
import { Errors } from "./errors";

export const DEFAULT_PAGE_LIMIT = 20;
export const MAX_PAGE_LIMIT = 50;

export interface CursorPayload {
  createdAt: string;
  id: string;
}

export interface PageMeta {
  nextCursor: string | null;
  hasMore: boolean;
}

export interface PaginatedResult<T> {
  data: T[];
  page: PageMeta;
}

export const paginationQuerySchema = z
  .object({
    limit: z.coerce
      .number()
      .int("limit must be an integer")
      .min(1, "limit must be at least 1")
      .max(MAX_PAGE_LIMIT, `limit cannot exceed ${MAX_PAGE_LIMIT}`)
      .default(DEFAULT_PAGE_LIMIT),
    cursor: z.string().trim().min(1).max(512).optional(),
  })
  .strict();

/**
 * Encodes a stable (createdAt, id) keyset pair into an opaque base64url cursor.
 */
export function encodeCursor(createdAt: Date, id: string): string {
  const payload: CursorPayload = {
    createdAt: createdAt.toISOString(),
    id,
  };
  return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
}

/**
 * Decodes and validates an opaque cursor token. Throws 400 if malformed.
 */
export function decodeCursor(cursor: string): { createdAt: Date; id: string } {
  try {
    const raw = Buffer.from(cursor, "base64url").toString("utf8");
    const parsed = JSON.parse(raw) as unknown;
    const schema = z.object({
      createdAt: z.string().datetime(),
      id: z.string().uuid(),
    });
    const validated = schema.safeParse(parsed);
    if (!validated.success) {
      throw Errors.badRequest("Invalid pagination cursor");
    }
    return {
      createdAt: new Date(validated.data.createdAt),
      id: validated.data.id,
    };
  } catch (err) {
    if (err instanceof Error && err.name === "AppError") {
      throw err;
    }
    throw Errors.badRequest("Invalid pagination cursor");
  }
}

/**
 * Builds a cursor-paginated envelope from rows fetched with limit + 1 lookahead.
 */
export function buildPaginatedResult<T extends { id: string; createdAt: Date }>(
  rows: T[],
  limit: number,
): PaginatedResult<T> {
  const hasMore = rows.length > limit;
  const data = hasMore ? rows.slice(0, limit) : rows;
  const last = data.at(-1);
  const nextCursor = hasMore && last ? encodeCursor(last.createdAt, last.id) : null;

  return {
    data,
    page: {
      nextCursor,
      hasMore,
    },
  };
}
