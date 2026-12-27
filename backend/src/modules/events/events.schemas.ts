import { EventStatus } from "@prisma/client";
import { z } from "zod";
import { paginationQuerySchema } from "../../utils/pagination";
import { safePlainText } from "../../utils/sanitize";

export const createEventSchema = z
  .object({
    title: safePlainText(3, 140, "title"),
    description: safePlainText(10, 4000, "description"),
    location: safePlainText(2, 160, "location"),
    startsAt: z.string().datetime("startsAt must be an ISO datetime string"),
    endsAt: z.string().datetime("endsAt must be an ISO datetime string").nullable().optional(),
    capacity: z.number().int().positive().max(100000).nullable().optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.endsAt && new Date(data.endsAt) < new Date(data.startsAt)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["endsAt"],
        message: "endsAt must be on or after startsAt",
      });
    }
  });

export const updateEventSchema = z
  .object({
    title: safePlainText(3, 140, "title").optional(),
    description: safePlainText(10, 4000, "description").optional(),
    location: safePlainText(2, 160, "location").optional(),
    startsAt: z.string().datetime("startsAt must be an ISO datetime string").optional(),
    endsAt: z.string().datetime("endsAt must be an ISO datetime string").nullable().optional(),
    capacity: z.number().int().positive().max(100000).nullable().optional(),
    status: z.nativeEnum(EventStatus).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one event field must be provided",
  });

export const listEventsQuerySchema = paginationQuerySchema
  .extend({
    q: z.string().trim().min(1).max(100).optional(),
  })
  .strict();

export const eventIdParamSchema = z
  .object({
    eventId: z.string().uuid("eventId must be a valid UUID"),
  })
  .strict();
