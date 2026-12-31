import { PostVisibility } from "@prisma/client";
import { z } from "zod";
import { safePlainText } from "../../utils/sanitize";

const ALLOWED_MEDIA_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const MAX_MEDIA_BYTES = 10 * 1024 * 1024; // 10 MB per attachment
const MAX_MEDIA_ATTACHMENTS = 4;

const postMediaSchema = z
  .object({
    s3Key: z
      .string()
      .trim()
      .min(3)
      .max(255)
      .refine(
        (v) => /^[a-zA-Z0-9/_\-.]+$/.test(v) && !v.includes(".."),
        "Invalid S3 media key",
      ),
    mediaType: z
      .string()
      .trim()
      .refine(
        (v) => ALLOWED_MEDIA_TYPES.has(v),
        "Unsupported mediaType; allowed: image/jpeg, image/png, image/webp, image/gif",
      ),
    sizeBytes: z
      .number()
      .int()
      .min(1, "sizeBytes must be greater than 0")
      .max(MAX_MEDIA_BYTES, `sizeBytes cannot exceed ${MAX_MEDIA_BYTES}`),
  })
  .strict();

const createPollSchema = z
  .object({
    options: z
      .array(safePlainText(1, 80, "pollOption"))
      .min(2, "Poll must have at least 2 options")
      .max(4, "Poll cannot have more than 4 options"),
    endsAt: z.string().datetime().nullable().optional(),
  })
  .strict();

export const createPostSchema = z
  .object({
    body: safePlainText(1, 3000, "body"),
    visibility: z.nativeEnum(PostVisibility).default(PostVisibility.PUBLIC),
    communityId: z.string().uuid("communityId must be a valid UUID").nullable().optional(),
    media: z
      .array(postMediaSchema)
      .max(MAX_MEDIA_ATTACHMENTS, `Cannot attach more than ${MAX_MEDIA_ATTACHMENTS} items`)
      .optional(),
    poll: createPollSchema.optional(),
  })
  .strict();

export const votePollSchema = z
  .object({
    optionId: z.string().uuid("optionId must be a valid UUID"),
  })
  .strict();

export const updatePostSchema = z
  .object({
    body: safePlainText(1, 3000, "body").optional(),
    visibility: z.nativeEnum(PostVisibility).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field (body or visibility) must be provided",
  });

export const postIdParamSchema = z
  .object({
    postId: z.string().uuid("postId must be a valid UUID"),
  })
  .strict();
