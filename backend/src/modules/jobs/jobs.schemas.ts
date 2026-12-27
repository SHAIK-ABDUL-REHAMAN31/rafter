import { EmploymentType, WorkplaceType } from "@prisma/client";
import { z } from "zod";
import { paginationQuerySchema } from "../../utils/pagination";
import { safePlainText } from "../../utils/sanitize";

const currencySchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{3}$/, "currency must be a 3-letter ISO code (e.g. INR, USD)");

export const createJobSchema = z
  .object({
    companyId: z.string().uuid("companyId must be a valid UUID"),
    title: safePlainText(3, 140, "title"),
    description: safePlainText(20, 8000, "description"),
    location: safePlainText(2, 120, "location"),
    employmentType: z.nativeEnum(EmploymentType),
    workplaceType: z.nativeEnum(WorkplaceType),
    salaryMin: z.number().nonnegative().max(100000000).nullable().optional(),
    salaryMax: z.number().nonnegative().max(100000000).nullable().optional(),
    currency: currencySchema.nullable().optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (
      data.salaryMin != null &&
      data.salaryMax != null &&
      data.salaryMax < data.salaryMin
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["salaryMax"],
        message: "salaryMax must be greater than or equal to salaryMin",
      });
    }
    if ((data.salaryMin != null || data.salaryMax != null) && !data.currency) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["currency"],
        message: "currency is required when salaryMin or salaryMax is specified",
      });
    }
  });

export const updateJobSchema = z
  .object({
    title: safePlainText(3, 140, "title").optional(),
    description: safePlainText(20, 8000, "description").optional(),
    location: safePlainText(2, 120, "location").optional(),
    employmentType: z.nativeEnum(EmploymentType).optional(),
    workplaceType: z.nativeEnum(WorkplaceType).optional(),
    salaryMin: z.number().nonnegative().max(100000000).nullable().optional(),
    salaryMax: z.number().nonnegative().max(100000000).nullable().optional(),
    currency: currencySchema.nullable().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one job field must be provided",
  });

export const listJobsQuerySchema = paginationQuerySchema
  .extend({
    q: z.string().trim().min(1).max(100).optional(),
    location: z.string().trim().min(1).max(100).optional(),
    workplaceType: z.nativeEnum(WorkplaceType).optional(),
    employmentType: z.nativeEnum(EmploymentType).optional(),
    companyId: z.string().uuid().optional(),
    postedAfter: z.string().datetime().optional(),
  })
  .strict();

export const jobIdParamSchema = z
  .object({
    jobId: z.string().uuid("jobId must be a valid UUID"),
  })
  .strict();

export const reportJobSchema = z
  .object({
    reason: safePlainText(10, 500, "reason"),
  })
  .strict();
