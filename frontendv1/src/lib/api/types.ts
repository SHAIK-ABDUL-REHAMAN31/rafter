export type ProfileVisibility = "PUBLIC" | "CONNECTIONS" | "PRIVATE";
export type PostVisibility = "PUBLIC" | "CONNECTIONS" | "PRIVATE";
export type ReactionType = "LIKE" | "CELEBRATE" | "INSIGHTFUL" | "SUPPORT";
export type UserRole = "USER" | "MODERATOR" | "ADMIN";
export type ConversationType = "DIRECT" | "GROUP";
export type EmploymentType = "FULL_TIME" | "PART_TIME" | "CONTRACT" | "INTERNSHIP";
export type WorkplaceType = "ONSITE" | "HYBRID" | "REMOTE";
export type ApplicationStatus =
  | "SUBMITTED"
  | "REVIEWING"
  | "SHORTLISTED"
  | "REJECTED"
  | "WITHDRAWN";
export type ConnectionStatus = "PENDING" | "ACCEPTED" | "REJECTED" | "CANCELLED";
export type ReportTargetType = "profile" | "post" | "comment" | "job" | "message" | "event";
export type BookmarkEntityType =
  | "POST"
  | "JOB"
  | "COURSE"
  | "EVENT"
  | "COMMUNITY"
  | "PROJECT";
export type UploadPurpose =
  | "AVATAR"
  | "COVER"
  | "POST_MEDIA"
  | "COMPANY_LOGO"
  | "RESUME"
  | "MESSAGE_ATTACHMENT";
export type ProjectStatus = "RECRUITING" | "ACTIVE" | "OPEN_SOURCE" | "COMPLETED";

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
  skills: string[];
  isVerified: boolean;
  onboardedAt: string | null;
  avatarKey: string | null;
  avatarUrl: string | null;
  coverKey: string | null;
  coverUrl: string | null;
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
  skills?: string[];
  onboarded?: boolean;
  avatarKey?: string | null;
  coverKey?: string | null;
  location?: string | null;
  websiteUrl?: string | null;
  profileVisibility?: ProfileVisibility;
}

export interface UpdateSettingsPayload {
  emailNotifications?: boolean;
  pushNotifications?: boolean;
  privacySettings?: Record<string, boolean | string>;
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

export interface PollOptionDto {
  id: string;
  label: string;
  sortOrder: number;
  voteCount: number;
}

export interface PollDto {
  id: string;
  endsAt: string | null;
  totalVotes: number;
  viewerVoteOptionId: string | null;
  options: PollOptionDto[];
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
  poll: PollDto | null;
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
  communityId?: string | null;
  media?: Array<{
    s3Key: string;
    mediaType: string;
    sizeBytes: number;
  }>;
  poll?: {
    options: string[];
    endsAt?: string | null;
  };
}

export interface CommentAuthorSummary {
  id: string;
  username: string;
  displayName: string;
  avatarKey: string | null;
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

export interface ConnectionUserSummary {
  id: string;
  username: string;
  displayName: string;
  headline: string;
  avatarKey: string | null;
}

export interface ConnectionDto {
  id: string;
  requesterId: string;
  recipientId: string;
  status: ConnectionStatus;
  peer: ConnectionUserSummary;
  createdAt: string;
  updatedAt: string;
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

export interface JobApplicationDto {
  id: string;
  jobId: string;
  applicantId: string;
  resumeKey: string | null;
  coverLetter: string | null;
  status: ApplicationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface EventDto {
  id: string;
  creatorId: string;
  creator?: {
    id: string;
    username: string;
    displayName: string;
    avatarKey: string | null;
  };
  title: string;
  description: string;
  startsAt: string;
  endsAt: string | null;
  location: string | null;
  capacity: number | null;
  registeredCount?: number;
  viewerRegistrationStatus?: "REGISTERED" | "CANCELLED" | null;
  status: string;
  createdAt: string;
  updatedAt?: string;
}

export interface CourseDto {
  id: string;
  creatorId?: string;
  title: string;
  description: string;
  category?: string;
  level: string;
  status: string;
  createdAt: string;
  updatedAt?: string;
}

export interface BookmarkDto {
  id: string;
  entityType: BookmarkEntityType;
  entityId: string;
  createdAt: string;
}

export interface CommunityDto {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  coverKey: string | null;
  coverUrl: string | null;
  avatarKey: string | null;
  avatarUrl: string | null;
  createdBy: string;
  isPrivate: boolean;
  memberCount: number;
  viewerRole: "MEMBER" | "MODERATOR" | "ADMIN" | null;
  isJoined: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectDto {
  id: string;
  ownerId: string;
  owner: {
    id: string;
    username: string;
    displayName: string;
    avatarKey: string | null;
  };
  title: string;
  slug: string;
  description: string;
  status: ProjectStatus;
  repoUrl: string | null;
  demoUrl: string | null;
  skills: string[];
  coverKey: string | null;
  memberCount: number;
  viewerRole: "OWNER" | "MEMBER" | "PENDING" | null;
  createdAt: string;
  updatedAt: string;
}

export interface UnifiedSearchResultDto {
  query: string;
  type:
    | "all"
    | "people"
    | "posts"
    | "jobs"
    | "events"
    | "courses"
    | "communities"
    | "projects";
  people: Array<{
    id: string;
    username: string;
    displayName: string;
    headline: string;
    avatarKey: string | null;
    isVerified: boolean;
  }>;
  posts: Array<{
    id: string;
    authorId: string;
    authorUsername: string;
    authorDisplayName: string;
    body: string;
    createdAt: string;
  }>;
  jobs: Array<{
    id: string;
    title: string;
    companyName: string;
    location: string;
    workplaceType: string;
    employmentType: string;
  }>;
  events: Array<{
    id: string;
    title: string;
    location: string;
    startsAt: string;
  }>;
  courses: Array<{
    id: string;
    title: string;
    category: string;
    level: string;
  }>;
  communities: Array<{
    id: string;
    name: string;
    slug: string;
    category: string;
    memberCount: number;
  }>;
  projects: Array<{
    id: string;
    title: string;
    slug: string;
    status: string;
    skills: string[];
  }>;
}

export interface PresignUploadResponse {
  uploadId: string;
  s3Key: string;
  uploadUrl: string;
  expiresInSeconds: number;
  requiredHeaders: Record<string, string>;
}

export interface BlockDto {
  blockerId: string;
  blockedId: string;
  createdAt: string;
  blocked?: {
    id: string;
    username: string;
    displayName: string;
    avatarKey: string | null;
  };
}
