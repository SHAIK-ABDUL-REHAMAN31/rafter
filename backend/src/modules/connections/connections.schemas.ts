import { z } from "zod";

export const createConnectionRequestSchema = z
  .object({
    recipientId: z.string().uuid("recipientId must be a valid UUID"),
  })
  .strict();

export const connectionRequestIdParamSchema = z
  .object({
    requestId: z.string().uuid("requestId must be a valid UUID"),
  })
  .strict();

export const connectionUserIdParamSchema = z
  .object({
    userId: z.string().uuid("userId must be a valid UUID"),
  })
  .strict();
