import { ReportStatus } from "@prisma/client";
import { z } from "zod";
import { paginationQuerySchema } from "../../utils/pagination";
import { safePlainText } from "../../utils/sanitize";

export const blockUserParamSchema = z
  .object({
    userId: z.string().uuid("userId must be a valid UUID"),
  })
  .strict();

export const createReportSchema = z
  .object({
    targetType: z.enum(["profile", "post", "comment", "job", "message", "event"]),
    targetId: z.string().uuid("targetId must be a valid UUID"),
    reason: safePlainText(10, 500, "reason"),
  })
  .strict();

export const reportIdParamSchema = z
  .object({
    reportId: z.string().uuid("reportId must be a valid UUID"),
  })
  .strict();

export const updateReportStatusSchema = z
  .object({
    status: z.nativeEnum(ReportStatus),
  })
  .strict();

export const listReportsQuerySchema = paginationQuerySchema
  .extend({
    status: z.nativeEnum(ReportStatus).optional(),
  })
  .strict();

export const listAuditEventsQuerySchema = paginationQuerySchema
  .extend({
    actorId: z.string().uuid("actorId must be a valid UUID").optional(),
    action: z.string().trim().min(1).max(80).optional(),
  })
  .strict();
