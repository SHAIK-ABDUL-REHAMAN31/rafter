import { ApplicationStatus } from "@prisma/client";
import { z } from "zod";
import { safePlainText } from "../../utils/sanitize";

const safeResumeKeySchema = z
  .string()
  .trim()
  .min(3)
  .max(255)
  .refine(
    (v) => /^[a-zA-Z0-9/_\-.]+$/.test(v) && !v.includes(".."),
    "Invalid resume S3 key",
  );

export const createApplicationSchema = z
  .object({
    resumeKey: safeResumeKeySchema.nullable().optional(),
    coverLetter: safePlainText(0, 4000, "coverLetter").nullable().optional(),
  })
  .strict();

export const updateApplicationStatusSchema = z
  .object({
    status: z.nativeEnum(ApplicationStatus),
  })
  .strict();

export const applicationJobParamSchema = z
  .object({
    jobId: z.string().uuid("jobId must be a valid UUID"),
  })
  .strict();

export const applicationIdParamSchema = z
  .object({
    applicationId: z.string().uuid("applicationId must be a valid UUID"),
  })
  .strict();
