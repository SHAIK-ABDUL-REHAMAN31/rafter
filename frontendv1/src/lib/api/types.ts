export type ProfileVisibility = "PUBLIC" | "CONNECTIONS" | "PRIVATE";
export type PostVisibility = "PUBLIC" | "CONNECTIONS" | "PRIVATE";
export type ReactionType = "LIKE" | "CELEBRATE" | "INSIGHTFUL" | "SUPPORT";
export type UserRole = "USER" | "MODERATOR" | "ADMIN";
export type ConversationType = "DIRECT" | "GROUP";
export type EmploymentType = "FULL_TIME" | "PART_TIME" | "CONTRACT" | "INTERNSHIP";
export type WorkplaceType = "ONSITE" | "HYBRID" | "REMOTE";
export type ReportTargetType = "profile" | "post" | "comment" | "job" | "message" | "event";

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    requestId?: string;
    details?: unknown;
  };
}

export interface ApiItemResponse<T> {
  data: T;
}

export interface PaginatedResponse<T> {
  data: T[];
  page: {
    nextCursor: string | null;
    hasMore: boolean;
  };
  unreadCount?: number;
}

export interface PaginationParams {
  limit?: number;
  cursor?: string | null;
}

export interface PublicProfileDto {
  id: string;
  username: string;
  displayName: string;
  headline: string;
  bio: string;
  avatarKey: string | null;
  coverKey: string | null;
  location: string | null;
  websiteUrl: string | null;
  profileVisibility: ProfileVisibility;
  createdAt: string;
}

export interface MyProfileDto extends PublicProfileDto {
  role: UserRole;
  settings: {
    emailNotifications: boolean;
    pushNotifications: boolean;
    privacySettings: Record<string, boolean | string>;
  };
}

export interface UpdateProfilePayload {
  username?: string;
  displayName?: string;
  headline?: string;
  bio?: string;
  avatarKey?: string | null;
  coverKey?: string | null;
  location?: string | null;
  websiteUrl?: string | null;
  profileVisibility?: ProfileVisibility;
}

export interface PostAuthorSummary {
  id: string;
  username: string;
  displayName: string;
  headline: string;
  avatarKey: string | null;
}

export interface PostDto {
  id: string;
  authorId: string;
  author: PostAuthorSummary;
  body: string;
  visibility: PostVisibility;
  media: Array<{
    id: string;
    s3Key: string;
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

export interface CreatePostPayload {
  body: string;
  visibility?: PostVisibility;
}

export interface NotificationActorSummary {
  id: string;
  username: string;
  displayName: string;
  avatarKey: string | null;
}

export interface NotificationDto {
  id: string;
  recipientId: string;
  actorId: string | null;
  actor: NotificationActorSummary | null;
  type: string;
  entityType: string;
  entityId: string | null;
  payload: Record<string, string | number | boolean | null>;
  readAt: string | null;
  createdAt: string;
}

export interface ConversationParticipantSummary {
  id: string;
  username: string;
  displayName: string;
  avatarKey: string | null;
}

export interface MessageDto {
  id: string;
  conversationId: string;
  senderId: string;
  sender: ConversationParticipantSummary;
  body: string;
  clientMessageId: string | null;
  attachments: Array<{
    id: string;
    s3Key: string;
    mediaType: string;
    sizeBytes: number;
  }>;
  createdAt: string;
  editedAt: string | null;
}

export interface ConversationDto {
  id: string;
  type: ConversationType;
  participants: ConversationParticipantSummary[];
  lastReadAt: string | null;
  lastMessage: MessageDto | null;
  createdAt: string;
  updatedAt: string;
}

export interface JobDto {
  id: string;
  companyId: string;
  company: {
    id: string;
    name: string;
    slug: string;
    logoKey: string | null;
    isVerified: boolean;
  };
  title: string;
  description: string;
  location: string;
  employmentType: EmploymentType;
  workplaceType: WorkplaceType;
  salaryMin: number | null;
  salaryMax: number | null;
  currency: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface EventDto {
  id: string;
  title: string;
  description: string;
  startsAt: string;
  endsAt: string | null;
  location: string | null;
  status: string;
  createdAt: string;
}

export interface CourseDto {
  id: string;
  title: string;
  description: string;
  level: string;
  status: string;
  createdAt: string;
}
