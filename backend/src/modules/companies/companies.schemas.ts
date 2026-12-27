import { z } from "zod";
import { normalizeUsername, safePlainText, safeWebsiteUrlSchema } from "../../utils/sanitize";

const SLUG_REGEX = /^[a-z0-9](?:[a-z0-9-]{1,48}[a-z0-9])$/;

const safeS3KeySchema = z
  .string()
  .trim()
  .min(3)
  .max(255)
  .refine((v) => /^[a-zA-Z0-9/_\-.]+$/.test(v) && !v.includes(".."), "Invalid S3 key");

export const companySlugSchema = z
  .string()
  .transform(normalizeUsername)
  .refine(
    (v) => SLUG_REGEX.test(v),
    "Slug must be 3-50 lowercase letters, numbers, or hyphens",
  );

export const createCompanySchema = z
  .object({
    name: safePlainText(2, 100, "name"),
    slug: companySlugSchema,
    description: safePlainText(0, 1500, "description").optional(),
    logoKey: safeS3KeySchema.nullable().optional(),
    websiteUrl: safeWebsiteUrlSchema.nullable().optional(),
  })
  .strict();

export const updateCompanySchema = z
  .object({
    name: safePlainText(2, 100, "name").optional(),
    description: safePlainText(0, 1500, "description").optional(),
    logoKey: safeS3KeySchema.nullable().optional(),
    websiteUrl: safeWebsiteUrlSchema.nullable().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one company field must be provided",
  });

export const companyIdParamSchema = z
  .object({
    companyId: z.string().trim().min(1).max(64).transform(normalizeUsername),
  })
  .strict();

export const addCompanyMemberSchema = z
  .object({
    userId: z.string().uuid("userId must be a valid UUID"),
    role: z.enum(["ADMIN", "RECRUITER"]).default("RECRUITER"),
  })
  .strict();
