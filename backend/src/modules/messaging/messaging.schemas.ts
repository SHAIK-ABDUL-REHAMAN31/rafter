import { z } from "zod";
import { safePlainText } from "../../utils/sanitize";

const ALLOWED_ATTACHMENT_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);

const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
const MAX_ATTACHMENTS = 4;

const messageAttachmentSchema = z
  .object({
    s3Key: z
      .string()
      .trim()
      .min(3)
      .max(255)
      .refine((v) => /^[a-zA-Z0-9/_\-.]+$/.test(v) && !v.includes(".."), "Invalid S3 key"),
    mediaType: z
      .string()
      .trim()
      .refine(
        (v) => ALLOWED_ATTACHMENT_TYPES.has(v),
        "Unsupported mediaType; allowed: image/jpeg, image/png, image/webp, application/pdf",
      ),
    sizeBytes: z
      .number()
      .int()
      .min(1)
      .max(MAX_ATTACHMENT_BYTES, `Attachment cannot exceed ${MAX_ATTACHMENT_BYTES} bytes`),
  })
  .strict();

export const createConversationSchema = z
  .object({
    participantIds: z
      .array(z.string().uuid("participantIds must contain valid UUIDs"))
      .min(1, "At least one participantId is required")
      .max(25, "Cannot exceed 25 participants"),
  })
  .strict();

export const sendMessageSchema = z
  .object({
    body: safePlainText(1, 2000, "body"),
    clientMessageId: z.string().trim().min(4).max(64).optional(),
    attachments: z
      .array(messageAttachmentSchema)
      .max(MAX_ATTACHMENTS, `Cannot attach more than ${MAX_ATTACHMENTS} files`)
      .optional(),
  })
  .strict();

export const editMessageSchema = z
  .object({
    body: safePlainText(1, 2000, "body"),
  })
  .strict();

export const markReadSchema = z
  .object({
    readAt: z.string().datetime().optional(),
  })
  .strict();

export const conversationIdParamSchema = z
  .object({
    conversationId: z.string().uuid("conversationId must be a valid UUID"),
  })
  .strict();

export const messageIdParamSchema = z
  .object({
    messageId: z.string().uuid("messageId must be a valid UUID"),
  })
  .strict();
