import { z } from "zod";
import { safePlainText } from "../../utils/sanitize";

export const createCommentSchema = z
  .object({
    body: safePlainText(1, 1500, "body"),
    parentCommentId: z.string().uuid("parentCommentId must be a valid UUID").nullable().optional(),
  })
  .strict();

export const updateCommentSchema = z
  .object({
    body: safePlainText(1, 1500, "body"),
  })
  .strict();

export const commentPostParamSchema = z
  .object({
    postId: z.string().uuid("postId must be a valid UUID"),
  })
  .strict();

export const commentIdParamSchema = z
  .object({
    commentId: z.string().uuid("commentId must be a valid UUID"),
  })
  .strict();
