import { ProjectStatus } from "@prisma/client";
import { z } from "zod";
import { paginationQuerySchema } from "../../utils/pagination";
import { safePlainText, safeWebsiteUrlSchema } from "../../utils/sanitize";

const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2)
  .max(60)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid slug format");

const safeS3KeySchema = z
  .string()
  .trim()
  .min(3)
  .max(255)
  .refine((v) => /^[a-zA-Z0-9/_\-.]+$/.test(v) && !v.includes(".."), "Invalid media key");

export const createProjectSchema = z
  .object({
    title: safePlainText(2, 100, "title"),
    slug: slugSchema.optional(),
    description: safePlainText(0, 1200, "description").optional(),
    status: z.nativeEnum(ProjectStatus).optional(),
    repoUrl: safeWebsiteUrlSchema.nullable().optional(),
    demoUrl: safeWebsiteUrlSchema.nullable().optional(),
    skills: z.array(safePlainText(1, 40, "skill")).max(15).optional(),
  })
  .strict();

export const updateProjectSchema = z
  .object({
    title: safePlainText(2, 100, "title").optional(),
    description: safePlainText(0, 1200, "description").optional(),
    status: z.nativeEnum(ProjectStatus).optional(),
    repoUrl: safeWebsiteUrlSchema.nullable().optional(),
    demoUrl: safeWebsiteUrlSchema.nullable().optional(),
    skills: z.array(safePlainText(1, 40, "skill")).max(15).optional(),
    coverKey: safeS3KeySchema.nullable().optional(),
  })
  .strict()
  .refine((d) => Object.keys(d).length > 0, {
    message: "At least one field must be provided",
  });

export const projectIdentifierParamSchema = z
  .object({
    idOrSlug: z.string().trim().min(1).max(80),
  })
  .strict();

export const listProjectsQuerySchema = paginationQuerySchema
  .extend({
    q: z.string().trim().min(1).max(100).optional(),
    status: z.nativeEnum(ProjectStatus).optional(),
  })
  .strict();

export const projectMemberParamSchema = z
  .object({
    idOrSlug: z.string().trim().min(1).max(80),
    userId: z.string().uuid("userId must be a valid UUID"),
  })
  .strict();

export const updateProjectMemberSchema = z
  .object({
    action: z.enum(["APPROVE", "REJECT"]),
  })
  .strict();
