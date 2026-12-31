import { PostVisibility, ReactionType, type Prisma, type PrismaClient } from "@prisma/client";
import { Errors } from "../../utils/errors";
import type {
  CreatePostInput,
  FeedQueryOptions,
  PollDto,
  PostRecord,
  PostRepository,
  ProfilePostsQueryOptions,
  UpdatePostInput,
} from "./posts.types";

const EMPTY_REACTIONS: Record<ReactionType, number> = {
  LIKE: 0,
  CELEBRATE: 0,
  INSIGHTFUL: 0,
  SUPPORT: 0,
};

type PostQueryRow = Prisma.PostGetPayload<{
  include: {
    author: {
      select: {
        id: true;
        username: true;
        displayName: true;
        headline: true;
        avatarKey: true;
        isVerified: true;
      };
    };
    media: true;
    reactions: {
      select: {
        userId: true;
        reactionType: true;
      };
    };
    comments: {
      where: { deletedAt: null };
      select: { id: true };
    };
    poll: {
      include: {
        options: { orderBy: { sortOrder: "asc" } };
        votes: { select: { userId: true; optionId: true } };
      };
    };
  };
}>;

function mapPoll(
  poll: PostQueryRow["poll"],
  viewerId?: string,
): PollDto | null {
  if (!poll) return null;
  const voteCounts = new Map<string, number>();
  let viewerVoteOptionId: string | null = null;
  for (const vote of poll.votes) {
    voteCounts.set(vote.optionId, (voteCounts.get(vote.optionId) ?? 0) + 1);
    if (viewerId && vote.userId === viewerId) {
      viewerVoteOptionId = vote.optionId;
    }
  }
  return {
    id: poll.id,
    endsAt: poll.endsAt ? poll.endsAt.toISOString() : null,
    totalVotes: poll.votes.length,
    viewerVoteOptionId,
    options: poll.options.map((opt) => ({
      id: opt.id,
      label: opt.label,
      sortOrder: opt.sortOrder,
      voteCount: voteCounts.get(opt.id) ?? 0,
    })),
  };
}

function mapPostRow(row: PostQueryRow, viewerId?: string): PostRecord {
  const counts: Record<ReactionType, number> = { ...EMPTY_REACTIONS };
  let viewerReaction: ReactionType | null = null;

  for (const r of row.reactions) {
    counts[r.reactionType] += 1;
    if (viewerId && r.userId === viewerId) {
      viewerReaction = r.reactionType;
    }
  }

  return {
    id: row.id,
    authorId: row.authorId,
    communityId: row.communityId,
    body: row.body,
    visibility: row.visibility,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    deletedAt: row.deletedAt,
    author: row.author,
    media: row.media.map((m) => ({
      id: m.id,
      s3Key: m.s3Key,
      mediaType: m.mediaType,
      sizeBytes: Number(m.sizeBytes),
      createdAt: m.createdAt,
    })),
    poll: mapPoll(row.poll, viewerId),
    reactionCounts: counts,
    totalReactions: row.reactions.length,
    commentCount: row.comments.length,
    viewerReaction,
  };
}

const POST_INCLUDE = {
  author: {
    select: {
      id: true,
      username: true,
      displayName: true,
      headline: true,
      avatarKey: true,
      isVerified: true,
    },
  },
  media: true,
  reactions: {
    select: {
      userId: true,
      reactionType: true,
    },
  },
  comments: {
    where: { deletedAt: null },
    select: { id: true },
  },
  poll: {
    include: {
      options: { orderBy: { sortOrder: "asc" as const } },
      votes: { select: { userId: true, optionId: true } },
    },
  },
} satisfies Prisma.PostInclude;

export class PrismaPostRepository implements PostRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async createPost(authorId: string, input: CreatePostInput): Promise<PostRecord> {
    const created = await this.prisma.$transaction(async (tx) => {
      return tx.post.create({
        data: {
          authorId,
          communityId: input.communityId ?? null,
          body: input.body,
          visibility: input.visibility,
          ...(input.media && input.media.length > 0
            ? {
                media: {
                  create: input.media.map((m) => ({
                    ownerId: authorId,
                    s3Key: m.s3Key,
                    mediaType: m.mediaType,
                    sizeBytes: BigInt(m.sizeBytes),
                  })),
                },
              }
            : {}),
          ...(input.poll && input.poll.options.length >= 2
            ? {
                poll: {
                  create: {
                    endsAt: input.poll.endsAt ? new Date(input.poll.endsAt) : null,
                    options: {
                      create: input.poll.options.map((label, idx) => ({
                        label,
                        sortOrder: idx,
                      })),
                    },
                  },
                },
              }
            : {}),
        },
        include: POST_INCLUDE,
      });
    });

    return mapPostRow(created, authorId);
  }

  async findPostById(postId: string, viewerId?: string): Promise<PostRecord | null> {
    const row = await this.prisma.post.findFirst({
      where: {
        id: postId,
        deletedAt: null,
        author: { isActive: true },
      },
      include: POST_INCLUDE,
    });

    return row ? mapPostRow(row, viewerId) : null;
  }

  async updatePost(postId: string, input: UpdatePostInput): Promise<PostRecord> {
    const updated = await this.prisma.post.update({
      where: { id: postId },
      data: {
        ...(input.body !== undefined ? { body: input.body } : {}),
        ...(input.visibility !== undefined ? { visibility: input.visibility } : {}),
      },
      include: POST_INCLUDE,
    });

    return mapPostRow(updated, updated.authorId);
  }

  async softDeletePost(postId: string): Promise<void> {
    await this.prisma.post.update({
      where: { id: postId },
      data: { deletedAt: new Date() },
    });
  }

  async listFeed(options: FeedQueryOptions): Promise<PostRecord[]> {
    const { viewerId, connectedUserIds, blockedUserIds, communityId, limit, cursor } = options;

    const rows = await this.prisma.post.findMany({
      where: {
        deletedAt: null,
        ...(communityId ? { communityId } : {}),
        author: {
          isActive: true,
          ...(blockedUserIds.length > 0 ? { id: { notIn: blockedUserIds } } : {}),
        },
        OR: [
          { authorId: viewerId },
          { visibility: PostVisibility.PUBLIC },
          ...(connectedUserIds.length > 0
            ? [
                {
                  authorId: { in: connectedUserIds },
                  visibility: PostVisibility.CONNECTIONS,
                },
              ]
            : []),
        ],
        ...(cursor
          ? {
              AND: [
                {
                  OR: [
                    { createdAt: { lt: cursor.createdAt } },
                    {
                      createdAt: cursor.createdAt,
                      id: { lt: cursor.id },
                    },
                  ],
                },
              ],
            }
          : {}),
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: limit + 1,
      include: POST_INCLUDE,
    });

    return rows.map((row) => mapPostRow(row, viewerId));
  }

  async listProfilePosts(options: ProfilePostsQueryOptions): Promise<PostRecord[]> {
    const { authorId, allowedVisibilities, viewerId, limit, cursor } = options;
    if (allowedVisibilities.length === 0) {
      return [];
    }

    const rows = await this.prisma.post.findMany({
      where: {
        deletedAt: null,
        authorId,
        visibility: { in: allowedVisibilities },
        ...(cursor
          ? {
              OR: [
                { createdAt: { lt: cursor.createdAt } },
                {
                  createdAt: cursor.createdAt,
                  id: { lt: cursor.id },
                },
              ],
            }
          : {}),
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: limit + 1,
      include: POST_INCLUDE,
    });

    return rows.map((row) => mapPostRow(row, viewerId));
  }

  async votePoll(postId: string, userId: string, optionId: string): Promise<PollDto> {
    const poll = await this.prisma.poll.findUnique({
      where: { postId },
      include: { options: { orderBy: { sortOrder: "asc" } } },
    });
    if (!poll) {
      throw Errors.notFound("This post does not have a poll");
    }
    if (poll.endsAt && poll.endsAt.getTime() < Date.now()) {
      throw Errors.badRequest("This poll has ended");
    }
    if (!poll.options.some((opt) => opt.id === optionId)) {
      throw Errors.badRequest("Invalid poll option");
    }

    await this.prisma.pollVote.upsert({
      where: { pollId_userId: { pollId: poll.id, userId } },
      create: { pollId: poll.id, userId, optionId },
      update: { optionId },
    });

    const refreshed = await this.prisma.poll.findUniqueOrThrow({
      where: { id: poll.id },
      include: {
        options: { orderBy: { sortOrder: "asc" } },
        votes: { select: { userId: true, optionId: true } },
      },
    });
    return mapPoll(refreshed, userId)!;
  }
}
