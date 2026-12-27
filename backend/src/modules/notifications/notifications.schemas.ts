import { z } from "zod";
import { paginationQuerySchema } from "../../utils/pagination";

export const listNotificationsQuerySchema = paginationQuerySchema
  .extend({
    unreadOnly: z
      .enum(["true", "false"])
      .optional()
      .transform((v) => v === "true"),
  })
  .strict();

export const notificationIdParamSchema = z
  .object({
    notificationId: z.string().uuid("notificationId must be a valid UUID"),
  })
  .strict();
