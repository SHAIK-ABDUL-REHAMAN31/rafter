export interface CommentAuthorSummary {
  id: string;
  username: string;
  displayName: string;
  avatarKey: string | null;
}

export interface CommentRecord {
  id: string;
  postId: string;
  authorId: string;
  parentCommentId: string | null;
  body: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  author: CommentAuthorSummary;
}

export interface CommentDto {
  id: string;
  postId: string;
  authorId: string;
  parentCommentId: string | null;
  author: CommentAuthorSummary;
  body: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCommentInput {
  body: string;
  parentCommentId?: string | null;
}

export interface ListCommentsOptions {
  postId: string;
  blockedUserIds: string[];
  limit: number;
  cursor?: { createdAt: Date; id: string };
}

export interface CommentRepository {
  createComment(
    postId: string,
    authorId: string,
    input: CreateCommentInput,
  ): Promise<CommentRecord>;
  findCommentById(commentId: string): Promise<CommentRecord | null>;
  listComments(options: ListCommentsOptions): Promise<CommentRecord[]>;
  updateComment(commentId: string, body: string): Promise<CommentRecord>;
  softDeleteComment(commentId: string): Promise<void>;
}
