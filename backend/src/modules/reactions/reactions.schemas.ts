import { ReactionType } from "@prisma/client";
import { z } from "zod";

export const upsertReactionSchema = z
  .object({
    reactionType: z.nativeEnum(ReactionType),
  })
  .strict();

export const reactionPostParamSchema = z
  .object({
    postId: z.string().uuid("postId must be a valid UUID"),
  })
  .strict();
