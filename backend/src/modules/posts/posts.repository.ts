import { PostVisibility, ReactionType, type Prisma, type PrismaClient } from "@prisma/client";
import type {
  CreatePostInput,
  FeedQueryOptions,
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
  };
}>;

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
}
