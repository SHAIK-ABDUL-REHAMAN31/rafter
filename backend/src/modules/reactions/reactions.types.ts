import type { ReactionType } from "@prisma/client";

export interface ReactionSummaryDto {
  postId: string;
  counts: Record<ReactionType, number>;
  total: number;
  viewerReaction: ReactionType | null;
}

export interface ReactionRepository {
  upsertReaction(
    postId: string,
    userId: string,
    reactionType: ReactionType,
  ): Promise<ReactionSummaryDto>;
  removeReaction(postId: string, userId: string): Promise<ReactionSummaryDto>;
  getSummary(postId: string, viewerId?: string): Promise<ReactionSummaryDto>;
}
