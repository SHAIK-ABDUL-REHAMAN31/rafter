import { ReactionType, type PrismaClient } from "@prisma/client";
import type { ReactionRepository, ReactionSummaryDto } from "./reactions.types";

const EMPTY_COUNTS: Record<ReactionType, number> = {
  LIKE: 0,
  CELEBRATE: 0,
  INSIGHTFUL: 0,
  SUPPORT: 0,
};

export class PrismaReactionRepository implements ReactionRepository {
  constructor(private readonly prisma: PrismaClient) {}

  private async buildSummary(
    client: Pick<PrismaClient, "reaction">,
    postId: string,
    viewerId?: string,
  ): Promise<ReactionSummaryDto> {
    const rows = await client.reaction.findMany({
      where: { postId },
      select: { userId: true, reactionType: true },
    });

    const counts: Record<ReactionType, number> = { ...EMPTY_COUNTS };
    let viewerReaction: ReactionType | null = null;

    for (const row of rows) {
      counts[row.reactionType] += 1;
      if (viewerId && row.userId === viewerId) {
        viewerReaction = row.reactionType;
      }
    }

    return {
      postId,
      counts,
      total: rows.length,
      viewerReaction,
    };
  }

  async upsertReaction(
    postId: string,
    userId: string,
    reactionType: ReactionType,
  ): Promise<ReactionSummaryDto> {
    return this.prisma.$transaction(async (tx) => {
      await tx.reaction.upsert({
        where: {
          postId_userId: { postId, userId },
        },
        create: {
          postId,
          userId,
          reactionType,
        },
        update: {
          reactionType,
        },
      });

      return this.buildSummary(tx, postId, userId);
    });
  }

  async removeReaction(postId: string, userId: string): Promise<ReactionSummaryDto> {
    return this.prisma.$transaction(async (tx) => {
      await tx.reaction.deleteMany({
        where: { postId, userId },
      });
      return this.buildSummary(tx, postId, userId);
    });
  }

  async getSummary(postId: string, viewerId?: string): Promise<ReactionSummaryDto> {
    return this.buildSummary(this.prisma, postId, viewerId);
  }
}
