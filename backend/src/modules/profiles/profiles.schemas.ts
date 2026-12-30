import { ProfileVisibility } from "@prisma/client";
import { z } from "zod";
import {
  normalizeUsername,
  safePlainText,
  safeWebsiteUrlSchema,
  usernameSchema,
} from "../../utils/sanitize";

const safeS3KeySchema = z
  .string()
  .trim()
  .min(3)
  .max(255)
  .refine(
    (v) => /^[a-zA-Z0-9/_\-.]+$/.test(v) && !v.includes(".."),
    "Invalid media key format",
  );

export const updateProfileSchema = z
  .object({
    username: usernameSchema.optional(),
    displayName: safePlainText(1, 80, "displayName").optional(),
    headline: safePlainText(0, 140, "headline").optional(),
    bio: safePlainText(0, 600, "bio").optional(),
    skills: z.array(safePlainText(1, 40, "skill")).max(20).optional(),
    onboarded: z.boolean().optional(),
    location: safePlainText(0, 100, "location").nullable().optional(),
    websiteUrl: safeWebsiteUrlSchema.nullable().optional(),
    avatarKey: safeS3KeySchema.nullable().optional(),
    coverKey: safeS3KeySchema.nullable().optional(),
    profileVisibility: z.nativeEnum(ProfileVisibility).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one profile field must be provided",
  });

export const updateSettingsSchema = z
  .object({
    emailNotifications: z.boolean().optional(),
    pushNotifications: z.boolean().optional(),
    privacySettings: z
      .record(z.string().min(1).max(40), z.union([z.boolean(), z.string().max(40)]))
      .optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one settings field must be provided",
  });

export const checkUsernameQuerySchema = z
  .object({
    username: usernameSchema,
  })
  .strict();

export const profileIdentifierParamSchema = z
  .object({
    username: z
      .string()
      .trim()
      .min(1)
      .max(64)
      .transform(normalizeUsername),
  })
  .strict();

export const suggestionsQuerySchema = z
  .object({
    limit: z.coerce.number().int().min(1).max(20).default(5),
  })
  .strict();
