import type { PrismaClient } from "@prisma/client";
import type {
  CommentRecord,
  CommentRepository,
  CreateCommentInput,
  ListCommentsOptions,
} from "./comments.types";

const COMMENT_INCLUDE = {
  author: {
    select: {
      id: true,
      username: true,
      displayName: true,
      avatarKey: true,
    },
  },
} as const;

export class PrismaCommentRepository implements CommentRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async createComment(
    postId: string,
    authorId: string,
    input: CreateCommentInput,
  ): Promise<CommentRecord> {
    return this.prisma.comment.create({
      data: {
        postId,
        authorId,
        parentCommentId: input.parentCommentId ?? null,
        body: input.body,
      },
      include: COMMENT_INCLUDE,
    });
  }

  async findCommentById(commentId: string): Promise<CommentRecord | null> {
    return this.prisma.comment.findFirst({
      where: {
        id: commentId,
        deletedAt: null,
      },
      include: COMMENT_INCLUDE,
    });
  }

  async listComments(options: ListCommentsOptions): Promise<CommentRecord[]> {
    const { postId, blockedUserIds, limit, cursor } = options;

    return this.prisma.comment.findMany({
      where: {
        postId,
        deletedAt: null,
        author: {
          isActive: true,
          ...(blockedUserIds.length > 0 ? { id: { notIn: blockedUserIds } } : {}),
        },
        ...(cursor
          ? {
              OR: [
                { createdAt: { gt: cursor.createdAt } },
                {
                  createdAt: cursor.createdAt,
                  id: { gt: cursor.id },
                },
              ],
            }
          : {}),
      },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      take: limit + 1,
      include: COMMENT_INCLUDE,
    });
  }

  async updateComment(commentId: string, body: string): Promise<CommentRecord> {
    return this.prisma.comment.update({
      where: { id: commentId },
      data: { body },
      include: COMMENT_INCLUDE,
    });
  }

  async softDeleteComment(commentId: string): Promise<void> {
    await this.prisma.comment.update({
      where: { id: commentId },
      data: { deletedAt: new Date() },
    });
  }
}
