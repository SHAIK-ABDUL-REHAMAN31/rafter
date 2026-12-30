import { z } from "zod";
import { paginationQuerySchema } from "../../utils/pagination";
import { safePlainText } from "../../utils/sanitize";

const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2)
  .max(60)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must contain lowercase letters, numbers, and hyphens only");

const safeS3KeySchema = z
  .string()
  .trim()
  .min(3)
  .max(255)
  .refine((v) => /^[a-zA-Z0-9/_\-.]+$/.test(v) && !v.includes(".."), "Invalid media key");

export const createCommunitySchema = z
  .object({
    name: safePlainText(2, 80, "name"),
    slug: slugSchema.optional(),
    description: safePlainText(0, 600, "description").optional(),
    category: safePlainText(2, 40, "category").optional(),
    isPrivate: z.boolean().optional(),
  })
  .strict();

export const updateCommunitySchema = z
  .object({
    name: safePlainText(2, 80, "name").optional(),
    description: safePlainText(0, 600, "description").optional(),
    category: safePlainText(2, 40, "category").optional(),
    isPrivate: z.boolean().optional(),
    coverKey: safeS3KeySchema.nullable().optional(),
    avatarKey: safeS3KeySchema.nullable().optional(),
  })
  .strict()
  .refine((d) => Object.keys(d).length > 0, {
    message: "At least one field must be provided",
  });

export const communityIdentifierParamSchema = z
  .object({
    idOrSlug: z.string().trim().min(1).max(80),
  })
  .strict();

export const listCommunitiesQuerySchema = paginationQuerySchema
  .extend({
    q: z.string().trim().min(1).max(100).optional(),
    category: z.string().trim().min(1).max(40).optional(),
  })
  .strict();
