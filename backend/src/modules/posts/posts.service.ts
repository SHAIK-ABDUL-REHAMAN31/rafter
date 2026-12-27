import { PostVisibility } from "@prisma/client";
import {
  requireAuthenticatedUser,
  requireNotBlocked,
  requireResourceOwner,
} from "../../core/policies/authorization";
import type { AuthenticatedUser } from "../../types/express";
import { Errors } from "../../utils/errors";
import {
  buildPaginatedResult,
  decodeCursor,
  encodeCursor,
  type PaginatedResult,
} from "../../utils/pagination";
import type { ProfileRepository } from "../profiles/profiles.types";
import type {
  CreatePostInput,
  PostDto,
  PostRecord,
  PostRepository,
  UpdatePostInput,
} from "./posts.types";

export function toPostDto(post: PostRecord): PostDto {
  return {
    id: post.id,
    authorId: post.authorId,
    author: post.author,
    body: post.body,
    visibility: post.visibility,
    media: post.media.map((m) => ({
      id: m.id,
      s3Key: m.s3Key,
      mediaType: m.mediaType,
      sizeBytes: m.sizeBytes,
    })),
    reactionCounts: post.reactionCounts,
    totalReactions: post.totalReactions,
    commentCount: post.commentCount,
    viewerReaction: post.viewerReaction,
    createdAt: post.createdAt.toISOString(),
    updatedAt: post.updatedAt.toISOString(),
  };
}

export class PostService {
  constructor(
    private readonly postRepo: PostRepository,
    private readonly profileRepo: ProfileRepository,
  ) {}

  async createPost(
    authUser: AuthenticatedUser | undefined,
    input: CreatePostInput,
  ): Promise<PostDto> {
    const user = requireAuthenticatedUser(authUser);
    await this.profileRepo.ensureProfile(user.id, user.email);

    if (input.media) {
      const expectedPrefix = `uploads/post_media/${user.id}/`;
      for (const item of input.media) {
        if (!item.s3Key.startsWith(expectedPrefix)) {
          throw Errors.forbidden("Post media key does not belong to the author");
        }
      }
    }

    const created = await this.postRepo.createPost(user.id, input);
    return toPostDto(created);
  }

  /**
   * Loads a post and verifies the viewer is allowed to access it (visibility + blocks).
   */
  async assertPostAccessible(
    postId: string,
    viewer?: AuthenticatedUser,
  ): Promise<PostRecord> {
    const post = await this.postRepo.findPostById(postId, viewer?.id);
    if (!post || post.deletedAt !== null) {
      throw Errors.notFound("Post not found");
    }

    if (viewer) {
      await requireNotBlocked(this.profileRepo, viewer.id, post.authorId);
    }

    const isOwner = viewer?.id === post.authorId;
    if (!isOwner) {
      if (post.visibility === PostVisibility.PRIVATE) {
        throw Errors.forbidden("This post is private");
      }
      if (post.visibility === PostVisibility.CONNECTIONS) {
        if (!viewer) {
          throw Errors.forbidden("This post is visible to connections only");
        }
        const connected = await this.profileRepo.areConnected(viewer.id, post.authorId);
        if (!connected) {
          throw Errors.forbidden("This post is visible to connections only");
        }
      }
    }

    return post;
  }

  async getPostById(postId: string, viewer?: AuthenticatedUser): Promise<PostDto> {
    const post = await this.assertPostAccessible(postId, viewer);
    return toPostDto(post);
  }

  async updatePost(
    postId: string,
    authUser: AuthenticatedUser | undefined,
    input: UpdatePostInput,
  ): Promise<PostDto> {
    const user = requireAuthenticatedUser(authUser);
    const existing = await this.postRepo.findPostById(postId, user.id);
    if (!existing || existing.deletedAt !== null) {
      throw Errors.notFound("Post not found");
    }

    requireResourceOwner(user, existing.authorId);
    const updated = await this.postRepo.updatePost(postId, input);
    return toPostDto(updated);
  }

  async deletePost(
    postId: string,
    authUser: AuthenticatedUser | undefined,
  ): Promise<void> {
    const user = requireAuthenticatedUser(authUser);
    const existing = await this.postRepo.findPostById(postId, user.id);
    if (!existing || existing.deletedAt !== null) {
      throw Errors.notFound("Post not found");
    }

    requireResourceOwner(user, existing.authorId, true);
    await this.postRepo.softDeletePost(postId);
  }

  async getFeed(
    authUser: AuthenticatedUser | undefined,
    pagination: { limit: number; cursor?: string },
  ): Promise<PaginatedResult<PostDto>> {
    const user = requireAuthenticatedUser(authUser);
    const cursor = pagination.cursor ? decodeCursor(pagination.cursor) : undefined;

    const [connectedUserIds, blockedUserIds] = await Promise.all([
      this.profileRepo.getAcceptedConnectionIds(user.id),
      this.profileRepo.getBlockedUserIds(user.id),
    ]);

    const rows = await this.postRepo.listFeed({
      viewerId: user.id,
      connectedUserIds,
      blockedUserIds,
      limit: pagination.limit,
      cursor,
    });

    const pageResult = buildPaginatedResult(rows, pagination.limit);
    return {
      data: pageResult.data.map(toPostDto),
      page: pageResult.page,
    };
  }

  async listProfilePosts(
    identifier: string,
    viewer: AuthenticatedUser | undefined,
    pagination: { limit: number; cursor?: string },
  ): Promise<PaginatedResult<PostDto>> {
    const target = await this.profileRepo.findByIdentifier(identifier);
    if (!target || !target.isActive) {
      throw Errors.notFound("Profile not found");
    }

    if (viewer) {
      await requireNotBlocked(this.profileRepo, viewer.id, target.id);
    }

    const isOwner = viewer?.id === target.id;
    const isConnected = viewer ? await this.profileRepo.areConnected(viewer.id, target.id) : false;

    if (!isOwner) {
      if (target.profileVisibility === "PRIVATE") {
        throw Errors.forbidden("This profile is private");
      }
      if (target.profileVisibility === "CONNECTIONS" && !isConnected) {
        throw Errors.forbidden("This profile is visible to connections only");
      }
    }

    const allowedVisibilities: PostVisibility[] = isOwner
      ? [PostVisibility.PUBLIC, PostVisibility.CONNECTIONS, PostVisibility.PRIVATE]
      : isConnected
        ? [PostVisibility.PUBLIC, PostVisibility.CONNECTIONS]
        : [PostVisibility.PUBLIC];

    const cursor = pagination.cursor ? decodeCursor(pagination.cursor) : undefined;

    const rows = await this.postRepo.listProfilePosts({
      authorId: target.id,
      allowedVisibilities,
      viewerId: viewer?.id,
      limit: pagination.limit,
      cursor,
    });

    const hasMore = rows.length > pagination.limit;
    const sliced = hasMore ? rows.slice(0, pagination.limit) : rows;
    const last = sliced.at(-1);

    return {
      data: sliced.map(toPostDto),
      page: {
        nextCursor: hasMore && last ? encodeCursor(last.createdAt, last.id) : null,
        hasMore,
      },
    };
  }
}
