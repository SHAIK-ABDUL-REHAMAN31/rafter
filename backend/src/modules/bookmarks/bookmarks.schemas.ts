import { BookmarkEntityType } from "@prisma/client";
import { z } from "zod";
import { paginationQuerySchema } from "../../utils/pagination";

export const upsertBookmarkSchema = z
  .object({
    entityType: z.nativeEnum(BookmarkEntityType),
    entityId: z.string().uuid("entityId must be a valid UUID"),
  })
  .strict();

export const bookmarkParamsSchema = z
  .object({
    entityType: z
      .string()
      .trim()
      .transform((v) => v.toUpperCase())
      .pipe(z.nativeEnum(BookmarkEntityType)),
    entityId: z.string().uuid("entityId must be a valid UUID"),
  })
  .strict();

export const listBookmarksQuerySchema = paginationQuerySchema
  .extend({
    entityType: z
      .string()
      .trim()
      .transform((v) => v.toUpperCase())
      .pipe(z.nativeEnum(BookmarkEntityType))
      .optional(),
  })
  .strict();
