import type { PostVisibility, ReactionType } from "@prisma/client";

export interface PostMediaItem {
  id: string;
  s3Key: string;
  mediaType: string;
  sizeBytes: number;
  createdAt: Date;
}

export interface PostAuthorSummary {
  id: string;
  username: string;
  displayName: string;
  headline: string;
  avatarKey: string | null;
  avatarUrl?: string | null;
  isVerified?: boolean;
}

export interface PostRecord {
  id: string;
  authorId: string;
  communityId?: string | null;
  body: string;
  visibility: PostVisibility;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  author: PostAuthorSummary;
  media: PostMediaItem[];
  reactionCounts: Record<ReactionType, number>;
  totalReactions: number;
  commentCount: number;
  viewerReaction: ReactionType | null;
}

export interface PostDto {
  id: string;
  authorId: string;
  communityId: string | null;
  author: PostAuthorSummary;
  body: string;
  visibility: PostVisibility;
  media: Array<{
    id: string;
    s3Key: string;
    url: string | null;
    mediaType: string;
    sizeBytes: number;
  }>;
  reactionCounts: Record<ReactionType, number>;
  totalReactions: number;
  commentCount: number;
  viewerReaction: ReactionType | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePostMediaInput {
  s3Key: string;
  mediaType: string;
  sizeBytes: number;
}

export interface CreatePostInput {
  body: string;
  visibility: PostVisibility;
  communityId?: string | null;
  media?: CreatePostMediaInput[];
}

export interface UpdatePostInput {
  body?: string;
  visibility?: PostVisibility;
}

export interface FeedQueryOptions {
  viewerId: string;
  connectedUserIds: string[];
  blockedUserIds: string[];
  communityId?: string;
  limit: number;
  cursor?: { createdAt: Date; id: string };
}

export interface ProfilePostsQueryOptions {
  authorId: string;
  allowedVisibilities: PostVisibility[];
  viewerId?: string;
  limit: number;
  cursor?: { createdAt: Date; id: string };
}

export interface PostRepository {
  createPost(authorId: string, input: CreatePostInput): Promise<PostRecord>;
  findPostById(postId: string, viewerId?: string): Promise<PostRecord | null>;
  updatePost(postId: string, input: UpdatePostInput): Promise<PostRecord>;
  softDeletePost(postId: string): Promise<void>;
  listFeed(options: FeedQueryOptions): Promise<PostRecord[]>;
  listProfilePosts(options: ProfilePostsQueryOptions): Promise<PostRecord[]>;
}
