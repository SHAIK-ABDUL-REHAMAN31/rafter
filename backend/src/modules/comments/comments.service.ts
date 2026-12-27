import {
  requireAuthenticatedUser,
  requireResourceOwner,
} from "../../core/policies/authorization";
import type { AuthenticatedUser } from "../../types/express";
import { Errors } from "../../utils/errors";
import {
  buildPaginatedResult,
  decodeCursor,
  type PaginatedResult,
} from "../../utils/pagination";
import type { NotificationService } from "../notifications/notifications.service";
import type { PostService } from "../posts/posts.service";
import type { ProfileRepository } from "../profiles/profiles.types";
import type {
  CommentDto,
  CommentRecord,
  CommentRepository,
  CreateCommentInput,
} from "./comments.types";

export function toCommentDto(comment: CommentRecord): CommentDto {
  return {
    id: comment.id,
    postId: comment.postId,
    authorId: comment.authorId,
    parentCommentId: comment.parentCommentId,
    author: comment.author,
    body: comment.body,
    createdAt: comment.createdAt.toISOString(),
    updatedAt: comment.updatedAt.toISOString(),
  };
}

export class CommentService {
  constructor(
    private readonly commentRepo: CommentRepository,
    private readonly postService: PostService,
    private readonly profileRepo: ProfileRepository,
    private readonly notificationService?: NotificationService,
  ) {}

  async createComment(
    postId: string,
    authUser: AuthenticatedUser | undefined,
    input: CreateCommentInput,
  ): Promise<CommentDto> {
    const user = requireAuthenticatedUser(authUser);
    await this.profileRepo.ensureProfile(user.id, user.email);
    const post = await this.postService.assertPostAccessible(postId, user);

    if (input.parentCommentId) {
      const parent = await this.commentRepo.findCommentById(input.parentCommentId);
      if (!parent || parent.deletedAt !== null || parent.postId !== postId) {
        throw Errors.badRequest("Parent comment does not exist on this post");
      }
      // Enforce 1-level reply nesting per Phase 5 specification.
      if (parent.parentCommentId !== null) {
        throw Errors.badRequest("Nested replies are limited to one level");
      }
    }

    const created = await this.commentRepo.createComment(postId, user.id, input);

    if (this.notificationService) {
      await this.notificationService.notify({
        recipientId: post.authorId,
        actorId: user.id,
        type: "POST_COMMENT",
        entityType: "comment",
        entityId: created.id,
        dedupeKey: `post_comment:${created.id}`,
        payload: { postId },
      });
    }

    return toCommentDto(created);
  }

  async listComments(
    postId: string,
    viewer: AuthenticatedUser | undefined,
    pagination: { limit: number; cursor?: string },
  ): Promise<PaginatedResult<CommentDto>> {
    await this.postService.assertPostAccessible(postId, viewer);
    const cursor = pagination.cursor ? decodeCursor(pagination.cursor) : undefined;
    const blockedUserIds = viewer
      ? await this.profileRepo.getBlockedUserIds(viewer.id)
      : [];

    const rows = await this.commentRepo.listComments({
      postId,
      blockedUserIds,
      limit: pagination.limit,
      cursor,
    });

    const pageResult = buildPaginatedResult(rows, pagination.limit);
    return {
      data: pageResult.data.map(toCommentDto),
      page: pageResult.page,
    };
  }

  async updateComment(
    commentId: string,
    authUser: AuthenticatedUser | undefined,
    body: string,
  ): Promise<CommentDto> {
    const user = requireAuthenticatedUser(authUser);
    const existing = await this.commentRepo.findCommentById(commentId);
    if (!existing || existing.deletedAt !== null) {
      throw Errors.notFound("Comment not found");
    }

    requireResourceOwner(user, existing.authorId);
    await this.postService.assertPostAccessible(existing.postId, user);

    const updated = await this.commentRepo.updateComment(commentId, body);
    return toCommentDto(updated);
  }

  async deleteComment(
    commentId: string,
    authUser: AuthenticatedUser | undefined,
  ): Promise<void> {
    const user = requireAuthenticatedUser(authUser);
    const existing = await this.commentRepo.findCommentById(commentId);
    if (!existing || existing.deletedAt !== null) {
      throw Errors.notFound("Comment not found");
    }

    requireResourceOwner(user, existing.authorId, true);
    await this.commentRepo.softDeleteComment(commentId);
  }
}
