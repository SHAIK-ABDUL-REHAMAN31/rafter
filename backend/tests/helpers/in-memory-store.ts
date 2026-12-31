import { randomUUID } from "node:crypto";
import {
  ApplicationStatus,
  CommunityRole,
  ConnectionStatus,
  ConversationType,
  CourseStatus,
  EventRegistrationStatus,
  EventStatus,
  JobStatus,
  PostVisibility,
  ProfileVisibility,
  ProjectMemberRole,
  ProjectStatus,
  ReactionType,
  ReportStatus,
  UploadStatus,
  type BookmarkEntityType,
  type UploadPurpose,
  type UserRole,
} from "@prisma/client";
import { SignJWT } from "jose";
import type { S3HeadResult, S3StorageClient } from "../../src/integrations/s3/s3.client";
import type {
  ApplicationRepository,
  CreateApplicationInput,
  JobApplicationRecord,
} from "../../src/modules/applications/applications.types";
import type {
  BookmarkRecord,
  BookmarkRepository,
} from "../../src/modules/bookmarks/bookmarks.types";
import type {
  CommentRecord,
  CommentRepository,
  CreateCommentInput,
  ListCommentsOptions,
} from "../../src/modules/comments/comments.types";
import type {
  CommunityRecord,
  CommunityRepository,
} from "../../src/modules/communities/communities.types";
import type {
  CompanyRecord,
  CompanyRepository,
  CreateCompanyInput,
  UpdateCompanyInput,
} from "../../src/modules/companies/companies.types";
import { buildCanonicalPairKey } from "../../src/modules/connections/connections.repository";
import type {
  ConnectionRecord,
  ConnectionRepository,
} from "../../src/modules/connections/connections.types";
import type {
  CourseRecord,
  CourseRepository,
  CreateCourseInput,
  UpdateCourseInput,
} from "../../src/modules/courses/courses.types";
import type {
  CreateEventInput,
  EventRecord,
  EventRepository,
  UpdateEventInput,
} from "../../src/modules/events/events.types";
import type {
  AuditEventRecord,
  BlockRecord,
  ModerationRepository,
  ReportRecord,
} from "../../src/modules/moderation/moderation.types";
import type {
  CreateJobInput,
  JobListFilters,
  JobRecord,
  JobRepository,
  UpdateJobInput,
} from "../../src/modules/jobs/jobs.types";
import type {
  ConversationRecord,
  MessageRecord,
  MessagingRepository,
  SendMessageInput,
} from "../../src/modules/messaging/messaging.types";
import type {
  CreateNotificationInput,
  ListNotificationsOptions,
  NotificationRecord,
  NotificationRepository,
} from "../../src/modules/notifications/notifications.types";
import type {
  CreatePostInput,
  FeedQueryOptions,
  PollDto,
  PostRecord,
  PostRepository,
  ProfilePostsQueryOptions,
  UpdatePostInput,
} from "../../src/modules/posts/posts.types";
import type {
  ProfileRecord,
  ProfileRepository,
  UpdateProfileInput,
  UpdateSettingsInput,
  UserSettingsRecord,
} from "../../src/modules/profiles/profiles.types";
import type {
  ProjectRecord,
  ProjectRepository,
} from "../../src/modules/projects/projects.types";
import type {
  ReactionRepository,
  ReactionSummaryDto,
} from "../../src/modules/reactions/reactions.types";
import type {
  SearchRepository,
} from "../../src/modules/search/search.types";
import type {
  CreateUploadInput,
  UploadRecord,
  UploadRepository,
} from "../../src/modules/uploads/uploads.types";
import { Errors } from "../../src/utils/errors";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const TEST_SUPABASE_URL = "https://test-project.supabase.co";
export const TEST_JWT_SECRET = "super-secret-test-jwt-signing-key-32-chars-min";

export async function signTestJwt(options: {
  sub: string;
  email?: string;
  issuer?: string;
  audience?: string;
  expiresIn?: string;
}): Promise<string> {
  const key = new TextEncoder().encode(TEST_JWT_SECRET);
  return new SignJWT({
    email: options.email ?? "user@rafter.dev",
    role: "authenticated",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(options.sub)
    .setIssuer(options.issuer ?? `${TEST_SUPABASE_URL}/auth/v1`)
    .setAudience(options.audience ?? "authenticated")
    .setIssuedAt()
    .setExpirationTime(options.expiresIn ?? "1h")
    .sign(key);
}

export class InMemoryS3StorageClient implements S3StorageClient {
  public objects = new Map<string, { contentLength: number; contentType: string }>();
  public configured = true;

  isConfigured(): boolean {
    return this.configured;
  }

  async createPresignedUploadUrl(params: {
    key: string;
    contentType: string;
    contentLength: number;
  }): Promise<{ uploadUrl: string; expiresInSeconds: number }> {
    return {
      uploadUrl: `https://rafter-test-bucket.s3.ap-south-1.amazonaws.com/${params.key}?sig=put`,
      expiresInSeconds: 300,
    };
  }

  async createPresignedDownloadUrl(
    key: string,
  ): Promise<{ downloadUrl: string; expiresInSeconds: number }> {
    return {
      downloadUrl: `https://rafter-test-bucket.s3.ap-south-1.amazonaws.com/${key}?sig=get`,
      expiresInSeconds: 300,
    };
  }

  async headObject(key: string): Promise<S3HeadResult> {
    const obj = this.objects.get(key);
    if (!obj) return { exists: false };
    return {
      exists: true,
      contentLength: obj.contentLength,
      contentType: obj.contentType,
    };
  }

  async deleteObject(key: string): Promise<void> {
    this.objects.delete(key);
  }
}

interface StoredPost {
  id: string;
  authorId: string;
  communityId?: string | null;
  body: string;
  visibility: PostVisibility;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  media: Array<{
    id: string;
    s3Key: string;
    mediaType: string;
    sizeBytes: number;
    createdAt: Date;
  }>;
  poll?: {
    id: string;
    endsAt: Date | null;
    options: Array<{ id: string; label: string; sortOrder: number }>;
    votes: Map<string, string>; // userId -> optionId
  } | null;
}

interface StoredComment {
  id: string;
  postId: string;
  authorId: string;
  parentCommentId: string | null;
  body: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

interface StoredConnection {
  id: string;
  requesterId: string;
  recipientId: string;
  pairKey: string;
  status: ConnectionStatus;
  createdAt: Date;
  updatedAt: Date;
}

interface StoredJob {
  id: string;
  companyId: string;
  createdBy: string;
  title: string;
  description: string;
  location: string;
  employmentType: JobRecord["employmentType"];
  workplaceType: JobRecord["workplaceType"];
  salaryMin: number | null;
  salaryMax: number | null;
  currency: string | null;
  status: JobStatus;
  createdAt: Date;
  updatedAt: Date;
}

interface StoredApplication {
  id: string;
  jobId: string;
  applicantId: string;
  resumeKey: string | null;
  coverLetter: string | null;
  status: ApplicationStatus;
  createdAt: Date;
  updatedAt: Date;
}

interface StoredConversation {
  id: string;
  type: ConversationType;
  directPairKey: string | null;
  createdAt: Date;
  updatedAt: Date;
  members: Array<{
    userId: string;
    joinedAt: Date;
    lastReadAt: Date | null;
  }>;
}

interface StoredMessage {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  clientMessageId: string | null;
  createdAt: Date;
  editedAt: Date | null;
  deletedAt: Date | null;
  attachments: Array<{
    id: string;
    s3Key: string;
    mediaType: string;
    sizeBytes: number;
    createdAt: Date;
  }>;
}

export class InMemoryDatabase {
  public profiles = new Map<string, ProfileRecord>();
  public settings = new Map<string, UserSettingsRecord>();
  public connections = new Map<string, StoredConnection>();
  public blocks = new Set<string>();
  public posts = new Map<string, StoredPost>();
  public reactions = new Map<string, Map<string, ReactionType>>();
  public comments = new Map<string, StoredComment>();
  public companies = new Map<string, CompanyRecord>();
  public companyMembers = new Map<string, Map<string, string>>();
  public jobs = new Map<string, StoredJob>();
  public jobReports = new Array<{ id: string; reporterId: string; jobId: string; reason: string }>();
  public applications = new Map<string, StoredApplication>();
  public notifications = new Map<string, NotificationRecord>();
  public conversations = new Map<string, StoredConversation>();
  public messages = new Map<string, StoredMessage>();
  public uploads = new Map<string, UploadRecord>();
  public events = new Map<string, EventRecord>();
  public eventRegistrations = new Map<string, EventRegistrationStatus>(); // `${eventId}:${userId}`
  public courses = new Map<string, CourseRecord>();
  public reports = new Map<string, ReportRecord>();
  public auditEvents: AuditEventRecord[] = [];
  public bookmarks = new Map<string, BookmarkRecord>();
  public communities = new Map<string, Omit<CommunityRecord, "viewerRole">>();
  public communityMembers = new Map<string, Map<string, CommunityRole>>();
  public projects = new Map<string, Omit<ProjectRecord, "viewerRole" | "memberCount" | "owner">>();
  public projectMembers = new Map<string, Map<string, ProjectMemberRole>>();
  private timeTick = 0;

  nextDate(): Date {
    this.timeTick += 1000;
    return new Date(Date.UTC(2026, 0, 1, 0, 0, 0) + this.timeTick);
  }

  addConnection(a: string, b: string): void {
    const pairKey = buildCanonicalPairKey(a, b);
    const now = this.nextDate();
    this.connections.set(pairKey, {
      id: randomUUID(),
      requesterId: a,
      recipientId: b,
      pairKey,
      status: ConnectionStatus.ACCEPTED,
      createdAt: now,
      updatedAt: now,
    });
  }

  addBlock(blocker: string, blocked: string): void {
    this.blocks.add(`${blocker}:${blocked}`);
  }

  seedProfile(overrides: Partial<ProfileRecord> & { id: string; username: string }): ProfileRecord {
    const now = this.nextDate();
    const record: ProfileRecord = {
      id: overrides.id,
      username: overrides.username.toLowerCase(),
      displayName: overrides.displayName ?? overrides.username,
      headline: overrides.headline ?? "",
      bio: overrides.bio ?? "",
      skills: overrides.skills ?? [],
      isVerified: overrides.isVerified ?? false,
      onboardedAt: overrides.onboardedAt ?? null,
      avatarKey: overrides.avatarKey ?? null,
      coverKey: overrides.coverKey ?? null,
      location: overrides.location ?? null,
      websiteUrl: overrides.websiteUrl ?? null,
      profileVisibility: overrides.profileVisibility ?? ProfileVisibility.PUBLIC,
      role: overrides.role ?? ("USER" as UserRole),
      isActive: overrides.isActive ?? true,
      createdAt: overrides.createdAt ?? now,
      updatedAt: overrides.updatedAt ?? now,
    };
    this.profiles.set(record.id, record);
    this.settings.set(record.id, {
      userId: record.id,
      emailNotifications: true,
      pushNotifications: true,
      privacySettings: {},
      createdAt: now,
      updatedAt: now,
    });
    return record;
  }
}

export function createInMemoryRepositories(db: InMemoryDatabase): {
  profiles: ProfileRepository;
  posts: PostRepository;
  reactions: ReactionRepository;
  comments: CommentRepository;
  connections: ConnectionRepository;
  companies: CompanyRepository;
  jobs: JobRepository;
  applications: ApplicationRepository;
  notifications: NotificationRepository;
  messaging: MessagingRepository;
  uploads: UploadRepository;
  events: EventRepository;
  courses: CourseRepository;
  moderation: ModerationRepository;
  bookmarks: BookmarkRepository;
  communities: CommunityRepository;
  projects: ProjectRepository;
  search: SearchRepository;
} {
  const profiles: ProfileRepository = {
    async findRoleAndStatusById(userId) {
      const p = db.profiles.get(userId);
      return p ? { role: p.role, isActive: p.isActive } : null;
    },
    async findById(id) {
      return db.profiles.get(id) ?? null;
    },
    async findByUsername(username) {
      const lower = username.toLowerCase();
      for (const p of db.profiles.values()) {
        if (p.username === lower) return p;
      }
      return null;
    },
    async findByIdentifier(usernameOrId) {
      if (UUID_REGEX.test(usernameOrId)) {
        const byId = db.profiles.get(usernameOrId);
        if (byId) return byId;
      }
      return profiles.findByUsername(usernameOrId);
    },
    async ensureProfile(userId, email) {
      let profile = db.profiles.get(userId);
      if (!profile) {
        const suffix = userId.replace(/-/g, "").slice(0, 8);
        profile = db.seedProfile({
          id: userId,
          username: `user_${suffix}`,
          displayName: email?.split("@")[0] ?? "Rafter User",
        });
      }
      const settings = db.settings.get(userId)!;
      return { profile, settings };
    },
    async getSettings(userId) {
      return db.settings.get(userId) ?? null;
    },
    async updateProfile(userId, input: UpdateProfileInput) {
      const existing = db.profiles.get(userId)!;
      const updated: ProfileRecord = {
        ...existing,
        ...(input.username !== undefined ? { username: input.username } : {}),
        ...(input.displayName !== undefined ? { displayName: input.displayName } : {}),
        ...(input.headline !== undefined ? { headline: input.headline } : {}),
        ...(input.bio !== undefined ? { bio: input.bio } : {}),
        ...(input.skills !== undefined ? { skills: input.skills } : {}),
        ...(input.onboardedAt !== undefined ? { onboardedAt: input.onboardedAt } : {}),
        ...(input.avatarKey !== undefined ? { avatarKey: input.avatarKey } : {}),
        ...(input.coverKey !== undefined ? { coverKey: input.coverKey } : {}),
        ...(input.location !== undefined ? { location: input.location } : {}),
        ...(input.websiteUrl !== undefined ? { websiteUrl: input.websiteUrl } : {}),
        ...(input.profileVisibility !== undefined
          ? { profileVisibility: input.profileVisibility }
          : {}),
        updatedAt: db.nextDate(),
      };
      db.profiles.set(userId, updated);
      return updated;
    },
    async updateSettings(userId, input: UpdateSettingsInput) {
      const existing = db.settings.get(userId)!;
      const updated: UserSettingsRecord = {
        ...existing,
        ...(input.emailNotifications !== undefined
          ? { emailNotifications: input.emailNotifications }
          : {}),
        ...(input.pushNotifications !== undefined
          ? { pushNotifications: input.pushNotifications }
          : {}),
        ...(input.privacySettings !== undefined
          ? { privacySettings: input.privacySettings }
          : {}),
        updatedAt: db.nextDate(),
      };
      db.settings.set(userId, updated);
      return updated;
    },
    async isUsernameTaken(username, excludeUserId) {
      const lower = username.toLowerCase();
      for (const p of db.profiles.values()) {
        if (p.username === lower && p.id !== excludeUserId) return true;
      }
      return false;
    },
    async isBlockedBetween(userA, userB) {
      return db.blocks.has(`${userA}:${userB}`) || db.blocks.has(`${userB}:${userA}`);
    },
    async areConnected(userA, userB) {
      if (userA === userB) return true;
      const conn = db.connections.get(buildCanonicalPairKey(userA, userB));
      return conn?.status === ConnectionStatus.ACCEPTED;
    },
    async getAcceptedConnectionIds(userId) {
      const ids: string[] = [];
      for (const conn of db.connections.values()) {
        if (conn.status !== ConnectionStatus.ACCEPTED) continue;
        if (conn.requesterId === userId) ids.push(conn.recipientId);
        else if (conn.recipientId === userId) ids.push(conn.requesterId);
      }
      return ids;
    },
    async getBlockedUserIds(userId) {
      const ids: string[] = [];
      for (const entry of db.blocks) {
        const [blocker, blocked] = entry.split(":");
        if (blocker === userId && blocked) ids.push(blocked);
        else if (blocked === userId && blocker) ids.push(blocker);
      }
      return ids;
    },
    async listSuggestions({ excludeUserIds, limit }) {
      const excluded = new Set(excludeUserIds);
      return Array.from(db.profiles.values())
        .filter(
          (p) =>
            p.isActive &&
            p.profileVisibility === ProfileVisibility.PUBLIC &&
            !excluded.has(p.id),
        )
        .sort(
          (a, b) =>
            Number(b.isVerified) - Number(a.isVerified) ||
            b.createdAt.getTime() - a.createdAt.getTime(),
        )
        .slice(0, limit);
    },
  };

  function hydratePost(stored: StoredPost, viewerId?: string): PostRecord {
    const author = db.profiles.get(stored.authorId)!;
    const postReactions = db.reactions.get(stored.id) ?? new Map<string, ReactionType>();
    const counts: Record<ReactionType, number> = {
      LIKE: 0,
      CELEBRATE: 0,
      INSIGHTFUL: 0,
      SUPPORT: 0,
    };
    for (const rType of postReactions.values()) {
      counts[rType] += 1;
    }

    let commentCount = 0;
    for (const c of db.comments.values()) {
      if (c.postId === stored.id && c.deletedAt === null) commentCount += 1;
    }

    let pollDto: PollDto | null = null;
    if (stored.poll) {
      const countsByOpt = new Map<string, number>();
      for (const optId of stored.poll.votes.values()) {
        countsByOpt.set(optId, (countsByOpt.get(optId) ?? 0) + 1);
      }
      pollDto = {
        id: stored.poll.id,
        endsAt: stored.poll.endsAt ? stored.poll.endsAt.toISOString() : null,
        totalVotes: stored.poll.votes.size,
        viewerVoteOptionId: viewerId ? (stored.poll.votes.get(viewerId) ?? null) : null,
        options: stored.poll.options.map((opt) => ({
          id: opt.id,
          label: opt.label,
          sortOrder: opt.sortOrder,
          voteCount: countsByOpt.get(opt.id) ?? 0,
        })),
      };
    }

    return {
      ...stored,
      poll: pollDto,
      author: {
        id: author.id,
        username: author.username,
        displayName: author.displayName,
        headline: author.headline,
        avatarKey: author.avatarKey,
      },
      reactionCounts: counts,
      totalReactions: postReactions.size,
      commentCount,
      viewerReaction: viewerId ? (postReactions.get(viewerId) ?? null) : null,
    };
  }

  const posts: PostRepository = {
    async createPost(authorId: string, input: CreatePostInput) {
      const now = db.nextDate();
      const post: StoredPost = {
        id: randomUUID(),
        authorId,
        communityId: input.communityId ?? null,
        body: input.body,
        visibility: input.visibility,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
        media: (input.media ?? []).map((m) => ({
          id: randomUUID(),
          s3Key: m.s3Key,
          mediaType: m.mediaType,
          sizeBytes: m.sizeBytes,
          createdAt: now,
        })),
        poll:
          input.poll && input.poll.options.length >= 2
            ? {
                id: randomUUID(),
                endsAt: input.poll.endsAt ? new Date(input.poll.endsAt) : null,
                options: input.poll.options.map((label, idx) => ({
                  id: randomUUID(),
                  label,
                  sortOrder: idx,
                })),
                votes: new Map<string, string>(),
              }
            : null,
      };
      db.posts.set(post.id, post);
      return hydratePost(post, authorId);
    },
    async findPostById(postId, viewerId) {
      const post = db.posts.get(postId);
      if (!post || post.deletedAt !== null) return null;
      return hydratePost(post, viewerId);
    },
    async updatePost(postId: string, input: UpdatePostInput) {
      const existing = db.posts.get(postId)!;
      const updated: StoredPost = {
        ...existing,
        ...(input.body !== undefined ? { body: input.body } : {}),
        ...(input.visibility !== undefined ? { visibility: input.visibility } : {}),
        updatedAt: db.nextDate(),
      };
      db.posts.set(postId, updated);
      return hydratePost(updated, updated.authorId);
    },
    async softDeletePost(postId) {
      const existing = db.posts.get(postId)!;
      db.posts.set(postId, { ...existing, deletedAt: db.nextDate() });
    },
    async listFeed(options: FeedQueryOptions) {
      const blockedSet = new Set(options.blockedUserIds);
      const connSet = new Set(options.connectedUserIds);
      const all = Array.from(db.posts.values())
        .filter((p) => {
          if (p.deletedAt !== null) return false;
          if (blockedSet.has(p.authorId)) return false;
          if (options.communityId && p.communityId !== options.communityId) return false;
          const visible =
            p.authorId === options.viewerId ||
            p.visibility === PostVisibility.PUBLIC ||
            (p.visibility === PostVisibility.CONNECTIONS && connSet.has(p.authorId));
          if (!visible) return false;
          if (options.cursor) {
            const ct = options.cursor.createdAt.getTime();
            const pt = p.createdAt.getTime();
            return pt < ct || (pt === ct && p.id < options.cursor.id);
          }
          return true;
        })
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime() || b.id.localeCompare(a.id))
        .slice(0, options.limit + 1);

      return all.map((p) => hydratePost(p, options.viewerId));
    },
    async listProfilePosts(options: ProfilePostsQueryOptions) {
      const allowed = new Set(options.allowedVisibilities);
      const all = Array.from(db.posts.values())
        .filter((p) => {
          if (p.deletedAt !== null || p.authorId !== options.authorId) return false;
          if (!allowed.has(p.visibility)) return false;
          if (options.cursor) {
            const ct = options.cursor.createdAt.getTime();
            const pt = p.createdAt.getTime();
            return pt < ct || (pt === ct && p.id < options.cursor.id);
          }
          return true;
        })
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime() || b.id.localeCompare(a.id))
        .slice(0, options.limit + 1);

      return all.map((p) => hydratePost(p, options.viewerId));
    },
    async votePoll(postId, userId, optionId) {
      const post = db.posts.get(postId);
      if (!post || !post.poll) {
        throw Errors.notFound("This post does not have a poll");
      }
      if (post.poll.endsAt && post.poll.endsAt.getTime() < Date.now()) {
        throw Errors.badRequest("This poll has ended");
      }
      if (!post.poll.options.some((opt) => opt.id === optionId)) {
        throw Errors.badRequest("Invalid poll option");
      }
      post.poll.votes.set(userId, optionId);
      return hydratePost(post, userId).poll!;
    },
  };

  function getReactionSummary(postId: string, viewerId?: string): ReactionSummaryDto {
    const map = db.reactions.get(postId) ?? new Map<string, ReactionType>();
    const counts: Record<ReactionType, number> = {
      LIKE: 0,
      CELEBRATE: 0,
      INSIGHTFUL: 0,
      SUPPORT: 0,
    };
    for (const rType of map.values()) {
      counts[rType] += 1;
    }
    return {
      postId,
      counts,
      total: map.size,
      viewerReaction: viewerId ? (map.get(viewerId) ?? null) : null,
    };
  }

  const reactions: ReactionRepository = {
    async upsertReaction(postId, userId, reactionType) {
      let map = db.reactions.get(postId);
      if (!map) {
        map = new Map();
        db.reactions.set(postId, map);
      }
      map.set(userId, reactionType);
      return getReactionSummary(postId, userId);
    },
    async removeReaction(postId, userId) {
      db.reactions.get(postId)?.delete(userId);
      return getReactionSummary(postId, userId);
    },
    async getSummary(postId, viewerId) {
      return getReactionSummary(postId, viewerId);
    },
  };

  function hydrateComment(stored: StoredComment): CommentRecord {
    const author = db.profiles.get(stored.authorId)!;
    return {
      ...stored,
      author: {
        id: author.id,
        username: author.username,
        displayName: author.displayName,
        avatarKey: author.avatarKey,
      },
    };
  }

  const comments: CommentRepository = {
    async createComment(postId: string, authorId: string, input: CreateCommentInput) {
      const now = db.nextDate();
      const comment: StoredComment = {
        id: randomUUID(),
        postId,
        authorId,
        parentCommentId: input.parentCommentId ?? null,
        body: input.body,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      };
      db.comments.set(comment.id, comment);
      return hydrateComment(comment);
    },
    async findCommentById(commentId) {
      const c = db.comments.get(commentId);
      if (!c || c.deletedAt !== null) return null;
      return hydrateComment(c);
    },
    async listComments(options: ListCommentsOptions) {
      const blockedSet = new Set(options.blockedUserIds);
      const list = Array.from(db.comments.values())
        .filter((c) => {
          if (c.postId !== options.postId || c.deletedAt !== null) return false;
          if (blockedSet.has(c.authorId)) return false;
          if (options.cursor) {
            const ct = options.cursor.createdAt.getTime();
            const mt = c.createdAt.getTime();
            return mt > ct || (mt === ct && c.id > options.cursor.id);
          }
          return true;
        })
        .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime() || a.id.localeCompare(b.id))
        .slice(0, options.limit + 1);

      return list.map(hydrateComment);
    },
    async updateComment(commentId, body) {
      const existing = db.comments.get(commentId)!;
      const updated: StoredComment = { ...existing, body, updatedAt: db.nextDate() };
      db.comments.set(commentId, updated);
      return hydrateComment(updated);
    },
    async softDeleteComment(commentId) {
      const existing = db.comments.get(commentId)!;
      db.comments.set(commentId, { ...existing, deletedAt: db.nextDate() });
    },
  };

  function hydrateConnection(row: StoredConnection): ConnectionRecord {
    const req = db.profiles.get(row.requesterId)!;
    const rec = db.profiles.get(row.recipientId)!;
    return {
      ...row,
      requester: {
        id: req.id,
        username: req.username,
        displayName: req.displayName,
        headline: req.headline,
        avatarKey: req.avatarKey,
      },
      recipient: {
        id: rec.id,
        username: rec.username,
        displayName: rec.displayName,
        headline: rec.headline,
        avatarKey: rec.avatarKey,
      },
    };
  }

  const connections: ConnectionRepository = {
    async findById(requestId) {
      for (const c of db.connections.values()) {
        if (c.id === requestId) return hydrateConnection(c);
      }
      return null;
    },
    async findByPairKey(pairKey) {
      const c = db.connections.get(pairKey);
      return c ? hydrateConnection(c) : null;
    },
    async createOrReopenRequest(requesterId, recipientId, pairKey) {
      const existing = db.connections.get(pairKey);
      if (existing) {
        if (existing.status === ConnectionStatus.ACCEPTED) {
          throw Errors.conflict("Users are already connected");
        }
        if (existing.status === ConnectionStatus.PENDING) {
          throw Errors.conflict("A connection request already exists between these users");
        }
        const updated: StoredConnection = {
          ...existing,
          requesterId,
          recipientId,
          status: ConnectionStatus.PENDING,
          updatedAt: db.nextDate(),
        };
        db.connections.set(pairKey, updated);
        return hydrateConnection(updated);
      }

      const now = db.nextDate();
      const created: StoredConnection = {
        id: randomUUID(),
        requesterId,
        recipientId,
        pairKey,
        status: ConnectionStatus.PENDING,
        createdAt: now,
        updatedAt: now,
      };
      db.connections.set(pairKey, created);
      return hydrateConnection(created);
    },
    async updateStatus(requestId, expectedStatus, nextStatus) {
      for (const [key, c] of db.connections.entries()) {
        if (c.id === requestId && c.status === expectedStatus) {
          const updated: StoredConnection = {
            ...c,
            status: nextStatus,
            updatedAt: db.nextDate(),
          };
          db.connections.set(key, updated);
          return hydrateConnection(updated);
        }
      }
      return null;
    },
    async listIncomingRequests(options) {
      const blocked = new Set(options.blockedUserIds);
      return Array.from(db.connections.values())
        .filter((c) => c.recipientId === options.userId && c.status === ConnectionStatus.PENDING && !blocked.has(c.requesterId))
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime() || b.id.localeCompare(a.id))
        .slice(0, options.limit + 1)
        .map(hydrateConnection);
    },
    async listOutgoingRequests(options) {
      const blocked = new Set(options.blockedUserIds);
      return Array.from(db.connections.values())
        .filter((c) => c.requesterId === options.userId && c.status === ConnectionStatus.PENDING && !blocked.has(c.recipientId))
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime() || b.id.localeCompare(a.id))
        .slice(0, options.limit + 1)
        .map(hydrateConnection);
    },
    async listAcceptedConnections(options) {
      const blocked = new Set(options.blockedUserIds);
      return Array.from(db.connections.values())
        .filter((c) => {
          if (c.status !== ConnectionStatus.ACCEPTED) return false;
          if (c.requesterId === options.userId) return !blocked.has(c.recipientId);
          if (c.recipientId === options.userId) return !blocked.has(c.requesterId);
          return false;
        })
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime() || b.id.localeCompare(a.id))
        .slice(0, options.limit + 1)
        .map(hydrateConnection);
    },
    async disconnectOrCancelPair(pairKey, actorId) {
      const existing = db.connections.get(pairKey);
      if (!existing) return null;
      if (
        existing.status === ConnectionStatus.ACCEPTED ||
        (existing.status === ConnectionStatus.PENDING && existing.requesterId === actorId)
      ) {
        const updated: StoredConnection = {
          ...existing,
          status: ConnectionStatus.CANCELLED,
          updatedAt: db.nextDate(),
        };
        db.connections.set(pairKey, updated);
        return hydrateConnection(updated);
      }
      return null;
    },
  };

  const companies: CompanyRepository = {
    async createCompany(ownerId: string, input: CreateCompanyInput) {
      for (const c of db.companies.values()) {
        if (c.slug === input.slug) {
          throw Errors.conflict("A company with that slug already exists");
        }
      }
      const now = db.nextDate();
      const company: CompanyRecord = {
        id: randomUUID(),
        name: input.name,
        slug: input.slug,
        description: input.description ?? "",
        logoKey: input.logoKey ?? null,
        websiteUrl: input.websiteUrl ?? null,
        isVerified: false,
        createdBy: ownerId,
        createdAt: now,
        updatedAt: now,
      };
      db.companies.set(company.id, company);
      db.companyMembers.set(company.id, new Map([[ownerId, "ADMIN"]]));
      return company;
    },
    async findByIdentifier(companyIdOrSlug) {
      if (UUID_REGEX.test(companyIdOrSlug)) {
        const byId = db.companies.get(companyIdOrSlug);
        if (byId) return byId;
      }
      const lower = companyIdOrSlug.toLowerCase();
      for (const c of db.companies.values()) {
        if (c.slug === lower) return c;
      }
      return null;
    },
    async updateCompany(companyId: string, input: UpdateCompanyInput) {
      const existing = db.companies.get(companyId)!;
      const updated: CompanyRecord = {
        ...existing,
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.logoKey !== undefined ? { logoKey: input.logoKey } : {}),
        ...(input.websiteUrl !== undefined ? { websiteUrl: input.websiteUrl } : {}),
        updatedAt: db.nextDate(),
      };
      db.companies.set(companyId, updated);
      return updated;
    },
    async isCompanyMember(companyId, userId) {
      return db.companyMembers.get(companyId)?.has(userId) ?? false;
    },
    async getMemberRole(companyId, userId) {
      return db.companyMembers.get(companyId)?.get(userId) ?? null;
    },
    async addMember(companyId, userId, role) {
      let map = db.companyMembers.get(companyId);
      if (!map) {
        map = new Map();
        db.companyMembers.set(companyId, map);
      }
      map.set(userId, role);
    },
  };

  function hydrateJob(row: StoredJob): JobRecord {
    const company = db.companies.get(row.companyId)!;
    return {
      ...row,
      company: {
        id: company.id,
        name: company.name,
        slug: company.slug,
        logoKey: company.logoKey,
        isVerified: company.isVerified,
      },
    };
  }

  const jobs: JobRepository = {
    async findJobOwnerInfo(jobId) {
      const j = db.jobs.get(jobId);
      return j ? { companyId: j.companyId, createdBy: j.createdBy } : null;
    },
    async createJob(createdBy: string, input: CreateJobInput) {
      const now = db.nextDate();
      const job: StoredJob = {
        id: randomUUID(),
        companyId: input.companyId,
        createdBy,
        title: input.title,
        description: input.description,
        location: input.location,
        employmentType: input.employmentType,
        workplaceType: input.workplaceType,
        salaryMin: input.salaryMin ?? null,
        salaryMax: input.salaryMax ?? null,
        currency: input.currency ?? null,
        status: JobStatus.DRAFT,
        createdAt: now,
        updatedAt: now,
      };
      db.jobs.set(job.id, job);
      return hydrateJob(job);
    },
    async findById(jobId) {
      const j = db.jobs.get(jobId);
      return j ? hydrateJob(j) : null;
    },
    async updateJob(jobId: string, input: UpdateJobInput) {
      const existing = db.jobs.get(jobId)!;
      const updated: StoredJob = {
        ...existing,
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.location !== undefined ? { location: input.location } : {}),
        ...(input.employmentType !== undefined ? { employmentType: input.employmentType } : {}),
        ...(input.workplaceType !== undefined ? { workplaceType: input.workplaceType } : {}),
        ...(input.salaryMin !== undefined ? { salaryMin: input.salaryMin } : {}),
        ...(input.salaryMax !== undefined ? { salaryMax: input.salaryMax } : {}),
        ...(input.currency !== undefined ? { currency: input.currency } : {}),
        updatedAt: db.nextDate(),
      };
      db.jobs.set(jobId, updated);
      return hydrateJob(updated);
    },
    async updateStatus(jobId, status) {
      const existing = db.jobs.get(jobId)!;
      const updated: StoredJob = { ...existing, status, updatedAt: db.nextDate() };
      db.jobs.set(jobId, updated);
      return hydrateJob(updated);
    },
    async listPublishedJobs(filters: JobListFilters) {
      const qLower = filters.q?.toLowerCase();
      const locLower = filters.location?.toLowerCase();
      return Array.from(db.jobs.values())
        .filter((j) => {
          if (j.status !== JobStatus.PUBLISHED) return false;
          if (filters.companyId && j.companyId !== filters.companyId) return false;
          if (filters.workplaceType && j.workplaceType !== filters.workplaceType) return false;
          if (filters.employmentType && j.employmentType !== filters.employmentType) return false;
          if (locLower && !j.location.toLowerCase().includes(locLower)) return false;
          if (filters.postedAfter && j.createdAt < filters.postedAfter) return false;
          if (
            qLower &&
            !j.title.toLowerCase().includes(qLower) &&
            !j.description.toLowerCase().includes(qLower)
          ) {
            return false;
          }
          if (filters.cursor) {
            const ct = filters.cursor.createdAt.getTime();
            const jt = j.createdAt.getTime();
            return jt < ct || (jt === ct && j.id < filters.cursor.id);
          }
          return true;
        })
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime() || b.id.localeCompare(a.id))
        .slice(0, filters.limit + 1)
        .map(hydrateJob);
    },
    async createReport(reporterId, jobId, reason) {
      const report = { id: randomUUID(), reporterId, jobId, reason };
      db.jobReports.push(report);
      return { id: report.id };
    },
  };

  function hydrateApplication(row: StoredApplication): JobApplicationRecord {
    const applicant = db.profiles.get(row.applicantId)!;
    const job = db.jobs.get(row.jobId)!;
    const company = db.companies.get(job.companyId)!;
    return {
      ...row,
      applicant: {
        id: applicant.id,
        username: applicant.username,
        displayName: applicant.displayName,
        headline: applicant.headline,
        avatarKey: applicant.avatarKey,
      },
      job: {
        id: job.id,
        title: job.title,
        companyId: job.companyId,
        companyName: company.name,
      },
    };
  }

  const applications: ApplicationRepository = {
    async createApplication(jobId: string, applicantId: string, input: CreateApplicationInput) {
      for (const a of db.applications.values()) {
        if (a.jobId === jobId && a.applicantId === applicantId) {
          throw Errors.conflict("You have already applied to this job");
        }
      }
      const now = db.nextDate();
      const appRow: StoredApplication = {
        id: randomUUID(),
        jobId,
        applicantId,
        resumeKey: input.resumeKey ?? null,
        coverLetter: input.coverLetter ?? null,
        status: ApplicationStatus.SUBMITTED,
        createdAt: now,
        updatedAt: now,
      };
      db.applications.set(appRow.id, appRow);
      return hydrateApplication(appRow);
    },
    async findById(applicationId) {
      const a = db.applications.get(applicationId);
      return a ? hydrateApplication(a) : null;
    },
    async listByApplicant(options) {
      return Array.from(db.applications.values())
        .filter((a) => a.applicantId === options.applicantId)
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime() || b.id.localeCompare(a.id))
        .slice(0, options.limit + 1)
        .map(hydrateApplication);
    },
    async listByJob(options) {
      return Array.from(db.applications.values())
        .filter((a) => a.jobId === options.jobId)
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime() || b.id.localeCompare(a.id))
        .slice(0, options.limit + 1)
        .map(hydrateApplication);
    },
    async updateStatus(applicationId, status) {
      const existing = db.applications.get(applicationId)!;
      const updated: StoredApplication = { ...existing, status, updatedAt: db.nextDate() };
      db.applications.set(applicationId, updated);
      return hydrateApplication(updated);
    },
  };

  const notifications: NotificationRepository = {
    async createOrDeduplicate(input: CreateNotificationInput) {
      if (input.dedupeKey) {
        for (const existing of db.notifications.values()) {
          if (
            existing.recipientId === input.recipientId &&
            existing.dedupeKey === input.dedupeKey
          ) {
            return existing;
          }
        }
      }
      const actor = input.actorId ? db.profiles.get(input.actorId) : null;
      const record: NotificationRecord = {
        id: randomUUID(),
        recipientId: input.recipientId,
        actorId: input.actorId ?? null,
        type: input.type,
        entityType: input.entityType,
        entityId: input.entityId ?? null,
        dedupeKey: input.dedupeKey ?? null,
        payload: input.payload ?? {},
        readAt: null,
        createdAt: db.nextDate(),
        actor: actor
          ? {
            id: actor.id,
            username: actor.username,
            displayName: actor.displayName,
            avatarKey: actor.avatarKey,
          }
          : null,
      };
      db.notifications.set(record.id, record);
      return record;
    },
    async listForRecipient(options: ListNotificationsOptions) {
      const allForRecipient = Array.from(db.notifications.values()).filter(
        (n) => n.recipientId === options.recipientId,
      );
      const unreadCount = allForRecipient.filter((n) => n.readAt === null).length;
      const filtered = allForRecipient
        .filter((n) => (options.unreadOnly ? n.readAt === null : true))
        .filter((n) => {
          if (!options.cursor) return true;
          const ct = options.cursor.createdAt.getTime();
          const nt = n.createdAt.getTime();
          return nt < ct || (nt === ct && n.id < options.cursor.id);
        })
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime() || b.id.localeCompare(a.id))
        .slice(0, options.limit + 1);
      return { rows: filtered, unreadCount };
    },
    async markRead(notificationId, recipientId) {
      const existing = db.notifications.get(notificationId);
      if (!existing || existing.recipientId !== recipientId) return null;
      if (existing.readAt) return existing;
      const updated: NotificationRecord = { ...existing, readAt: db.nextDate() };
      db.notifications.set(notificationId, updated);
      return updated;
    },
    async markAllRead(recipientId) {
      let count = 0;
      for (const [id, n] of db.notifications.entries()) {
        if (n.recipientId === recipientId && n.readAt === null) {
          db.notifications.set(id, { ...n, readAt: db.nextDate() });
          count += 1;
        }
      }
      return count;
    },
  };

  function hydrateMessage(m: StoredMessage): MessageRecord {
    const sender = db.profiles.get(m.senderId)!;
    return {
      ...m,
      sender: {
        id: sender.id,
        username: sender.username,
        displayName: sender.displayName,
        avatarKey: sender.avatarKey,
      },
    };
  }

  function hydrateConversation(c: StoredConversation): ConversationRecord {
    const msgs = Array.from(db.messages.values())
      .filter((m) => m.conversationId === c.id && m.deletedAt === null)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime() || b.id.localeCompare(a.id));

    return {
      id: c.id,
      type: c.type,
      directPairKey: c.directPairKey,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
      members: c.members.map((m) => {
        const u = db.profiles.get(m.userId)!;
        return {
          userId: m.userId,
          joinedAt: m.joinedAt,
          lastReadAt: m.lastReadAt,
          user: {
            id: u.id,
            username: u.username,
            displayName: u.displayName,
            avatarKey: u.avatarKey,
          },
        };
      }),
      lastMessage: msgs[0] ? hydrateMessage(msgs[0]) : null,
    };
  }

  const messaging: MessagingRepository = {
    async getOrCreateDirectConversation(userA, userB, pairKey) {
      for (const c of db.conversations.values()) {
        if (c.directPairKey === pairKey) return hydrateConversation(c);
      }
      const now = db.nextDate();
      const created: StoredConversation = {
        id: randomUUID(),
        type: ConversationType.DIRECT,
        directPairKey: pairKey,
        createdAt: now,
        updatedAt: now,
        members: [
          { userId: userA, joinedAt: now, lastReadAt: null },
          { userId: userB, joinedAt: now, lastReadAt: null },
        ],
      };
      db.conversations.set(created.id, created);
      return hydrateConversation(created);
    },
    async createGroupConversation(memberIds) {
      const now = db.nextDate();
      const created: StoredConversation = {
        id: randomUUID(),
        type: ConversationType.GROUP,
        directPairKey: null,
        createdAt: now,
        updatedAt: now,
        members: memberIds.map((userId) => ({ userId, joinedAt: now, lastReadAt: null })),
      };
      db.conversations.set(created.id, created);
      return hydrateConversation(created);
    },
    async findConversationById(conversationId) {
      const c = db.conversations.get(conversationId);
      return c ? hydrateConversation(c) : null;
    },
    async isMember(conversationId, userId) {
      const c = db.conversations.get(conversationId);
      return c ? c.members.some((m) => m.userId === userId) : false;
    },
    async listConversationsForUser(options) {
      return Array.from(db.conversations.values())
        .filter((c) => c.members.some((m) => m.userId === options.userId))
        .filter((c) => {
          if (!options.cursor) return true;
          const ct = options.cursor.updatedAt.getTime();
          const ut = c.updatedAt.getTime();
          return ut < ct || (ut === ct && c.id < options.cursor.id);
        })
        .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime() || b.id.localeCompare(a.id))
        .slice(0, options.limit + 1)
        .map(hydrateConversation);
    },
    async sendMessage(conversationId: string, senderId: string, input: SendMessageInput) {
      if (input.clientMessageId) {
        for (const existing of db.messages.values()) {
          if (
            existing.conversationId === conversationId &&
            existing.senderId === senderId &&
            existing.clientMessageId === input.clientMessageId &&
            existing.deletedAt === null
          ) {
            return { message: hydrateMessage(existing), deduplicated: true };
          }
        }
      }
      const now = db.nextDate();
      const msg: StoredMessage = {
        id: randomUUID(),
        conversationId,
        senderId,
        body: input.body,
        clientMessageId: input.clientMessageId ?? null,
        createdAt: now,
        editedAt: null,
        deletedAt: null,
        attachments: (input.attachments ?? []).map((a) => ({
          id: randomUUID(),
          s3Key: a.s3Key,
          mediaType: a.mediaType,
          sizeBytes: a.sizeBytes,
          createdAt: now,
        })),
      };
      db.messages.set(msg.id, msg);
      const convo = db.conversations.get(conversationId)!;
      convo.updatedAt = now;
      return { message: hydrateMessage(msg), deduplicated: false };
    },
    async listMessages(options) {
      return Array.from(db.messages.values())
        .filter((m) => m.conversationId === options.conversationId && m.deletedAt === null)
        .filter((m) => {
          if (!options.cursor) return true;
          const ct = options.cursor.createdAt.getTime();
          const mt = m.createdAt.getTime();
          return mt < ct || (mt === ct && m.id < options.cursor.id);
        })
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime() || b.id.localeCompare(a.id))
        .slice(0, options.limit + 1)
        .map(hydrateMessage);
    },
    async markConversationRead(conversationId, userId, readAt) {
      const convo = db.conversations.get(conversationId)!;
      for (const m of convo.members) {
        if (m.userId === userId) {
          m.lastReadAt = readAt;
        }
      }
      return readAt;
    },
    async findMessageById(messageId) {
      const m = db.messages.get(messageId);
      if (!m || m.deletedAt !== null) return null;
      return hydrateMessage(m);
    },
    async editMessage(messageId, body) {
      const m = db.messages.get(messageId)!;
      const updated: StoredMessage = { ...m, body, editedAt: db.nextDate() };
      db.messages.set(messageId, updated);
      return hydrateMessage(updated);
    },
    async softDeleteMessage(messageId) {
      const m = db.messages.get(messageId)!;
      db.messages.set(messageId, { ...m, deletedAt: db.nextDate() });
    },
  };

  const uploads: UploadRepository = {
    async createPending(input: CreateUploadInput) {
      const record: UploadRecord = {
        id: randomUUID(),
        ownerId: input.ownerId,
        purpose: input.purpose as UploadPurpose,
        s3Key: input.s3Key,
        mimeType: input.mimeType,
        sizeBytes: input.sizeBytes,
        status: UploadStatus.PENDING,
        createdAt: db.nextDate(),
        completedAt: null,
        deletedAt: null,
      };
      db.uploads.set(record.id, record);
      return record;
    },
    async findById(uploadId) {
      const u = db.uploads.get(uploadId);
      return u && u.deletedAt === null ? u : null;
    },
    async listAbandonedPending(olderThan, limit) {
      const cutoff = olderThan.getTime();
      return Array.from(db.uploads.values())
        .filter(
          (u) =>
            u.status === UploadStatus.PENDING &&
            u.deletedAt === null &&
            u.createdAt.getTime() < cutoff,
        )
        .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
        .slice(0, limit);
    },
    async markCompleted(uploadId) {
      const u = db.uploads.get(uploadId)!;
      const updated: UploadRecord = {
        ...u,
        status: UploadStatus.COMPLETED,
        completedAt: db.nextDate(),
      };
      db.uploads.set(uploadId, updated);
      return updated;
    },
    async markDeleted(uploadId) {
      const u = db.uploads.get(uploadId)!;
      db.uploads.set(uploadId, {
        ...u,
        status: UploadStatus.DELETED,
        deletedAt: db.nextDate(),
      });
    },
  };

  function hydrateEvent(row: EventRecord, viewerId?: string): EventRecord {
    const creator = db.profiles.get(row.creatorId)!;
    let registeredCount = 0;
    let viewerRegistrationStatus: EventRegistrationStatus | null = null;
    for (const [key, status] of db.eventRegistrations.entries()) {
      const [eid, uid] = key.split(":");
      if (eid === row.id && status === EventRegistrationStatus.REGISTERED) {
        registeredCount += 1;
        if (viewerId && uid === viewerId) {
          viewerRegistrationStatus = status;
        }
      }
    }
    return {
      ...row,
      creator: {
        id: creator.id,
        username: creator.username,
        displayName: creator.displayName,
        avatarKey: creator.avatarKey,
      },
      registeredCount,
      viewerRegistrationStatus,
    };
  }

  const events: EventRepository = {
    async createEvent(creatorId: string, input: CreateEventInput) {
      const now = db.nextDate();
      const creator = db.profiles.get(creatorId)!;
      const record: EventRecord = {
        id: randomUUID(),
        creatorId,
        title: input.title,
        description: input.description,
        location: input.location,
        startsAt: input.startsAt,
        endsAt: input.endsAt ?? null,
        capacity: input.capacity ?? null,
        status: EventStatus.DRAFT,
        createdAt: now,
        updatedAt: now,
        creator: {
          id: creator.id,
          username: creator.username,
          displayName: creator.displayName,
          avatarKey: creator.avatarKey,
        },
        registeredCount: 0,
        viewerRegistrationStatus: null,
      };
      db.events.set(record.id, record);
      return record;
    },
    async findById(eventId, viewerId) {
      const row = db.events.get(eventId);
      return row ? hydrateEvent(row, viewerId) : null;
    },
    async listPublished(options) {
      const qLower = options.q?.toLowerCase();
      return Array.from(db.events.values())
        .filter((e) => {
          if (e.status !== EventStatus.PUBLISHED) return false;
          if (
            qLower &&
            !e.title.toLowerCase().includes(qLower) &&
            !e.description.toLowerCase().includes(qLower) &&
            !e.location.toLowerCase().includes(qLower)
          ) {
            return false;
          }
          if (options.cursor) {
            const ct = options.cursor.createdAt.getTime();
            const et = e.createdAt.getTime();
            return et < ct || (et === ct && e.id < options.cursor.id);
          }
          return true;
        })
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime() || b.id.localeCompare(a.id))
        .slice(0, options.limit + 1)
        .map((e) => hydrateEvent(e, options.viewerId));
    },
    async updateEvent(eventId: string, input: UpdateEventInput, viewerId?: string) {
      const existing = db.events.get(eventId)!;
      const updated: EventRecord = {
        ...existing,
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.location !== undefined ? { location: input.location } : {}),
        ...(input.startsAt !== undefined ? { startsAt: input.startsAt } : {}),
        ...(input.endsAt !== undefined ? { endsAt: input.endsAt } : {}),
        ...(input.capacity !== undefined ? { capacity: input.capacity } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        updatedAt: db.nextDate(),
      };
      db.events.set(eventId, updated);
      return hydrateEvent(updated, viewerId);
    },
    async registerUser(eventId, userId) {
      const existing = db.events.get(eventId);
      if (!existing) throw Errors.notFound("Event not found");
      if (existing.status !== EventStatus.PUBLISHED) {
        throw Errors.conflict("Registrations are only open for published events");
      }
      const key = `${eventId}:${userId}`;
      if (db.eventRegistrations.get(key) === EventRegistrationStatus.REGISTERED) {
        return hydrateEvent(existing, userId);
      }
      const current = hydrateEvent(existing, userId);
      if (existing.capacity !== null && current.registeredCount >= existing.capacity) {
        throw Errors.conflict("Event capacity has been reached");
      }
      db.eventRegistrations.set(key, EventRegistrationStatus.REGISTERED);
      return hydrateEvent(existing, userId);
    },
    async cancelRegistration(eventId, userId) {
      const existing = db.events.get(eventId);
      if (!existing) throw Errors.notFound("Event not found");
      const key = `${eventId}:${userId}`;
      if (db.eventRegistrations.get(key) !== EventRegistrationStatus.REGISTERED) {
        throw Errors.notFound("Active event registration not found");
      }
      db.eventRegistrations.set(key, EventRegistrationStatus.CANCELLED);
      return hydrateEvent(existing, userId);
    },
  };

  const courses: CourseRepository = {
    async createCourse(creatorId: string, input: CreateCourseInput) {
      const now = db.nextDate();
      const creator = db.profiles.get(creatorId)!;
      const record: CourseRecord = {
        id: randomUUID(),
        creatorId,
        title: input.title,
        description: input.description,
        category: input.category ?? "general",
        level: input.level ?? "beginner",
        status: CourseStatus.DRAFT,
        createdAt: now,
        updatedAt: now,
        creator: {
          id: creator.id,
          username: creator.username,
          displayName: creator.displayName,
          avatarKey: creator.avatarKey,
        },
      };
      db.courses.set(record.id, record);
      return record;
    },
    async findById(courseId) {
      return db.courses.get(courseId) ?? null;
    },
    async listPublished(options) {
      const qLower = options.q?.toLowerCase();
      return Array.from(db.courses.values())
        .filter((c) => {
          if (c.status !== CourseStatus.PUBLISHED) return false;
          if (
            options.category &&
            c.category.toLowerCase() !== options.category.toLowerCase()
          ) {
            return false;
          }
          if (options.level && c.level !== options.level) return false;
          if (
            qLower &&
            !c.title.toLowerCase().includes(qLower) &&
            !c.description.toLowerCase().includes(qLower)
          ) {
            return false;
          }
          if (options.cursor) {
            const ct = options.cursor.createdAt.getTime();
            const rt = c.createdAt.getTime();
            return rt < ct || (rt === ct && c.id < options.cursor.id);
          }
          return true;
        })
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime() || b.id.localeCompare(a.id))
        .slice(0, options.limit + 1);
    },
    async updateCourse(courseId: string, input: UpdateCourseInput) {
      const existing = db.courses.get(courseId)!;
      const updated: CourseRecord = {
        ...existing,
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.category !== undefined ? { category: input.category } : {}),
        ...(input.level !== undefined ? { level: input.level } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        updatedAt: db.nextDate(),
      };
      db.courses.set(courseId, updated);
      return updated;
    },
  };

  const moderation: ModerationRepository = {
    async blockUser(blockerId, blockedId) {
      db.blocks.add(`${blockerId}:${blockedId}`);
      const blocked = db.profiles.get(blockedId)!;
      return {
        blockerId,
        blockedId,
        createdAt: db.nextDate(),
        blocked: {
          id: blocked.id,
          username: blocked.username,
          displayName: blocked.displayName,
          avatarKey: blocked.avatarKey,
        },
      };
    },
    async unblockUser(blockerId, blockedId) {
      return db.blocks.delete(`${blockerId}:${blockedId}`);
    },
    async listBlocks(blockerId) {
      const results: BlockRecord[] = [];
      for (const entry of db.blocks) {
        const [blocker, blocked] = entry.split(":");
        if (blocker === blockerId && blocked) {
          const p = db.profiles.get(blocked)!;
          results.push({
            blockerId,
            blockedId: blocked,
            createdAt: db.nextDate(),
            blocked: {
              id: p.id,
              username: p.username,
              displayName: p.displayName,
              avatarKey: p.avatarKey,
            },
          });
        }
      }
      return results;
    },
    async createReport(input) {
      const reporter = db.profiles.get(input.reporterId)!;
      const report: ReportRecord = {
        id: randomUUID(),
        reporterId: input.reporterId,
        targetType: input.targetType,
        targetId: input.targetId,
        reason: input.reason,
        status: ReportStatus.OPEN,
        createdAt: db.nextDate(),
        reporter: {
          id: reporter.id,
          username: reporter.username,
          displayName: reporter.displayName,
          avatarKey: reporter.avatarKey,
        },
      };
      db.reports.set(report.id, report);
      return report;
    },
    async findReportById(reportId) {
      return db.reports.get(reportId) ?? null;
    },
    async listReports(options) {
      return Array.from(db.reports.values())
        .filter((r) => !options.status || r.status === options.status)
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime() || b.id.localeCompare(a.id))
        .slice(0, options.limit + 1);
    },
    async updateReportStatus(reportId, status) {
      const existing = db.reports.get(reportId)!;
      const updated: ReportRecord = { ...existing, status };
      db.reports.set(reportId, updated);
      return updated;
    },
    async recordAuditEvent(input) {
      const event: AuditEventRecord = {
        id: randomUUID(),
        actorId: input.actorId,
        action: input.action,
        targetType: input.targetType,
        targetId: input.targetId ?? null,
        metadata: input.metadata ?? {},
        createdAt: db.nextDate(),
      };
      db.auditEvents.push(event);
      return event;
    },
    async listAuditEvents(options) {
      return [...db.auditEvents]
        .filter((e) => {
          if (options.actorId && e.actorId !== options.actorId) return false;
          if (options.action && e.action !== options.action) return false;
          return true;
        })
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime() || b.id.localeCompare(a.id))
        .slice(0, options.limit + 1);
    },
    async deactivateAccount(userId) {
      const p = db.profiles.get(userId);
      if (!p || !p.isActive) return false;
      db.profiles.set(userId, { ...p, isActive: false, updatedAt: db.nextDate() });
      return true;
    },
  };

  const bookmarks: BookmarkRepository = {
    async upsertBookmark(userId, entityType: BookmarkEntityType, entityId) {
      const key = `${userId}:${entityType}:${entityId}`;
      const existing = db.bookmarks.get(key);
      if (existing) return existing;
      const record: BookmarkRecord = {
        id: randomUUID(),
        userId,
        entityType,
        entityId,
        createdAt: db.nextDate(),
      };
      db.bookmarks.set(key, record);
      return record;
    },
    async removeBookmark(userId, entityType, entityId) {
      return db.bookmarks.delete(`${userId}:${entityType}:${entityId}`);
    },
    async listBookmarks({ userId, entityType, limit, cursor }) {
      return Array.from(db.bookmarks.values())
        .filter((b) => {
          if (b.userId !== userId) return false;
          if (entityType && b.entityType !== entityType) return false;
          if (cursor) {
            return (
              b.createdAt.getTime() < cursor.createdAt.getTime() ||
              (b.createdAt.getTime() === cursor.createdAt.getTime() && b.id < cursor.id)
            );
          }
          return true;
        })
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime() || b.id.localeCompare(a.id))
        .slice(0, limit + 1);
    },
  };

  function hydrateCommunity(id: string, viewerId?: string): CommunityRecord | null {
    const base = db.communities.get(id);
    if (!base) return null;
    const members = db.communityMembers.get(id) ?? new Map<string, CommunityRole>();
    return {
      ...base,
      memberCount: members.size,
      viewerRole: viewerId ? (members.get(viewerId) ?? null) : null,
    };
  }

  const communities: CommunityRepository = {
    async createCommunity(creatorId, input) {
      for (const c of db.communities.values()) {
        if (c.slug === input.slug) throw Errors.conflict("Slug already exists");
      }
      const now = db.nextDate();
      const id = randomUUID();
      db.communities.set(id, {
        id,
        name: input.name,
        slug: input.slug,
        description: input.description ?? "",
        category: input.category ?? "general",
        coverKey: null,
        avatarKey: null,
        createdBy: creatorId,
        isPrivate: input.isPrivate ?? false,
        memberCount: 1,
        createdAt: now,
        updatedAt: now,
      });
      const members = new Map<string, CommunityRole>();
      members.set(creatorId, CommunityRole.ADMIN);
      db.communityMembers.set(id, members);
      return hydrateCommunity(id, creatorId)!;
    },
    async findByIdentifier(idOrSlug, viewerId) {
      if (UUID_REGEX.test(idOrSlug)) return hydrateCommunity(idOrSlug, viewerId);
      for (const c of db.communities.values()) {
        if (c.slug === idOrSlug.toLowerCase()) return hydrateCommunity(c.id, viewerId);
      }
      return null;
    },
    async listCommunities({ viewerId, q, category, limit }) {
      const needle = q?.toLowerCase();
      return Array.from(db.communities.values())
        .filter((c) => {
          if (category && c.category.toLowerCase() !== category.toLowerCase()) return false;
          if (needle) {
            return (
              c.name.toLowerCase().includes(needle) ||
              c.description.toLowerCase().includes(needle) ||
              c.category.toLowerCase().includes(needle)
            );
          }
          return true;
        })
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .slice(0, limit + 1)
        .map((c) => hydrateCommunity(c.id, viewerId)!);
    },
    async updateCommunity(id, input, viewerId) {
      const existing = db.communities.get(id)!;
      db.communities.set(id, {
        ...existing,
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.category !== undefined ? { category: input.category } : {}),
        ...(input.isPrivate !== undefined ? { isPrivate: input.isPrivate } : {}),
        ...(input.coverKey !== undefined ? { coverKey: input.coverKey } : {}),
        ...(input.avatarKey !== undefined ? { avatarKey: input.avatarKey } : {}),
        updatedAt: db.nextDate(),
      });
      return hydrateCommunity(id, viewerId)!;
    },
    async joinCommunity(communityId, userId) {
      const members = db.communityMembers.get(communityId) ?? new Map<string, CommunityRole>();
      if (!members.has(userId)) members.set(userId, CommunityRole.MEMBER);
      db.communityMembers.set(communityId, members);
      return hydrateCommunity(communityId, userId)!;
    },
    async leaveCommunity(communityId, userId) {
      const members = db.communityMembers.get(communityId);
      members?.delete(userId);
      return hydrateCommunity(communityId, userId)!;
    },
    async isMember(communityId, userId) {
      return db.communityMembers.get(communityId)?.has(userId) ?? false;
    },
  };

  function hydrateProject(id: string, viewerId?: string): ProjectRecord | null {
    const base = db.projects.get(id);
    if (!base) return null;
    const owner = db.profiles.get(base.ownerId)!;
    const members = db.projectMembers.get(id) ?? new Map<string, ProjectMemberRole>();
    const acceptedCount = Array.from(members.values()).filter(
      (r) => r !== ProjectMemberRole.PENDING,
    ).length;
    return {
      ...base,
      owner: {
        id: owner.id,
        username: owner.username,
        displayName: owner.displayName,
        avatarKey: owner.avatarKey,
      },
      memberCount: Math.max(1, acceptedCount),
      viewerRole: viewerId ? (members.get(viewerId) ?? null) : null,
    };
  }

  const projects: ProjectRepository = {
    async createProject(ownerId, input) {
      const now = db.nextDate();
      const id = randomUUID();
      db.projects.set(id, {
        id,
        ownerId,
        title: input.title,
        slug: input.slug,
        description: input.description ?? "",
        status: input.status ?? ProjectStatus.RECRUITING,
        repoUrl: input.repoUrl ?? null,
        demoUrl: input.demoUrl ?? null,
        skills: input.skills ?? [],
        coverKey: null,
        createdAt: now,
        updatedAt: now,
      });
      const members = new Map<string, ProjectMemberRole>();
      members.set(ownerId, ProjectMemberRole.OWNER);
      db.projectMembers.set(id, members);
      return hydrateProject(id, ownerId)!;
    },
    async findByIdentifier(idOrSlug, viewerId) {
      if (UUID_REGEX.test(idOrSlug)) return hydrateProject(idOrSlug, viewerId);
      for (const p of db.projects.values()) {
        if (p.slug === idOrSlug.toLowerCase()) return hydrateProject(p.id, viewerId);
      }
      return null;
    },
    async listProjects({ viewerId, q, status, limit }) {
      const needle = q?.toLowerCase();
      return Array.from(db.projects.values())
        .filter((p) => {
          if (status && p.status !== status) return false;
          if (needle) {
            return (
              p.title.toLowerCase().includes(needle) ||
              p.description.toLowerCase().includes(needle)
            );
          }
          return true;
        })
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .slice(0, limit + 1)
        .map((p) => hydrateProject(p.id, viewerId)!);
    },
    async updateProject(id, input, viewerId) {
      const existing = db.projects.get(id)!;
      db.projects.set(id, {
        ...existing,
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.repoUrl !== undefined ? { repoUrl: input.repoUrl } : {}),
        ...(input.demoUrl !== undefined ? { demoUrl: input.demoUrl } : {}),
        ...(input.skills !== undefined ? { skills: input.skills } : {}),
        ...(input.coverKey !== undefined ? { coverKey: input.coverKey } : {}),
        updatedAt: db.nextDate(),
      });
      return hydrateProject(id, viewerId)!;
    },
    async requestJoin(projectId, userId) {
      const members = db.projectMembers.get(projectId) ?? new Map<string, ProjectMemberRole>();
      if (!members.has(userId)) members.set(userId, ProjectMemberRole.PENDING);
      db.projectMembers.set(projectId, members);
      return hydrateProject(projectId, userId)!;
    },
    async updateMemberRole(projectId, userId, role, viewerId) {
      const members = db.projectMembers.get(projectId) ?? new Map<string, ProjectMemberRole>();
      if (role === "REJECT") {
        members.delete(userId);
      } else {
        members.set(userId, role);
      }
      db.projectMembers.set(projectId, members);
      return hydrateProject(projectId, viewerId)!;
    },
  };

  const search: SearchRepository = {
    async search({ q, type, limit, viewerId, blockedUserIds, connectedUserIds }) {
      const needle = q.toLowerCase();
      const blocked = new Set(blockedUserIds);
      const connected = new Set(connectedUserIds);
      const include = (t: string) => type === "all" || type === t;

      const people = include("people")
        ? Array.from(db.profiles.values())
            .filter(
              (p) =>
                p.isActive &&
                p.profileVisibility === ProfileVisibility.PUBLIC &&
                !blocked.has(p.id) &&
                (p.username.toLowerCase().includes(needle) ||
                  p.displayName.toLowerCase().includes(needle) ||
                  p.headline.toLowerCase().includes(needle)),
            )
            .slice(0, limit)
            .map((p) => ({
              id: p.id,
              username: p.username,
              displayName: p.displayName,
              headline: p.headline,
              avatarKey: p.avatarKey,
              isVerified: p.isVerified,
            }))
        : [];

      const posts = include("posts")
        ? Array.from(db.posts.values())
            .filter((p) => {
              if (p.deletedAt !== null || blocked.has(p.authorId)) return false;
              if (!p.body.toLowerCase().includes(needle)) return false;
              if (p.visibility === PostVisibility.PUBLIC) return true;
              if (viewerId && p.authorId === viewerId) return true;
              return p.visibility === PostVisibility.CONNECTIONS && connected.has(p.authorId);
            })
            .slice(0, limit)
            .map((p) => {
              const author = db.profiles.get(p.authorId)!;
              return {
                id: p.id,
                authorId: p.authorId,
                authorUsername: author.username,
                authorDisplayName: author.displayName,
                body: p.body,
                createdAt: p.createdAt.toISOString(),
              };
            })
        : [];

      const jobs = include("jobs")
        ? Array.from(db.jobs.values())
            .filter(
              (j) =>
                j.status === JobStatus.PUBLISHED &&
                (j.title.toLowerCase().includes(needle) ||
                  j.description.toLowerCase().includes(needle) ||
                  j.location.toLowerCase().includes(needle)),
            )
            .slice(0, limit)
            .map((j) => ({
              id: j.id,
              title: j.title,
              companyName: db.companies.get(j.companyId)?.name ?? "",
              location: j.location,
              workplaceType: j.workplaceType,
              employmentType: j.employmentType,
            }))
        : [];

      const events = include("events")
        ? Array.from(db.events.values())
            .filter(
              (e) =>
                e.status === EventStatus.PUBLISHED &&
                (e.title.toLowerCase().includes(needle) ||
                  e.description.toLowerCase().includes(needle) ||
                  e.location.toLowerCase().includes(needle)),
            )
            .slice(0, limit)
            .map((e) => ({
              id: e.id,
              title: e.title,
              location: e.location,
              startsAt: e.startsAt.toISOString(),
            }))
        : [];

      const courses = include("courses")
        ? Array.from(db.courses.values())
            .filter(
              (c) =>
                c.status === CourseStatus.PUBLISHED &&
                (c.title.toLowerCase().includes(needle) ||
                  c.description.toLowerCase().includes(needle) ||
                  c.category.toLowerCase().includes(needle)),
            )
            .slice(0, limit)
            .map((c) => ({
              id: c.id,
              title: c.title,
              category: c.category,
              level: c.level,
            }))
        : [];

      const communityItems = include("communities")
        ? Array.from(db.communities.values())
            .filter(
              (c) =>
                c.name.toLowerCase().includes(needle) ||
                c.description.toLowerCase().includes(needle),
            )
            .slice(0, limit)
            .map((c) => ({
              id: c.id,
              name: c.name,
              slug: c.slug,
              category: c.category,
              memberCount: db.communityMembers.get(c.id)?.size ?? 0,
            }))
        : [];

      const projectItems = include("projects")
        ? Array.from(db.projects.values())
            .filter(
              (p) =>
                p.title.toLowerCase().includes(needle) ||
                p.description.toLowerCase().includes(needle),
            )
            .slice(0, limit)
            .map((p) => ({
              id: p.id,
              title: p.title,
              slug: p.slug,
              status: p.status,
              skills: p.skills,
            }))
        : [];

      return {
        query: q,
        type,
        people,
        posts,
        jobs,
        events,
        courses,
        communities: communityItems,
        projects: projectItems,
      };
    },
  };

  return {
    profiles,
    posts,
    reactions,
    comments,
    connections,
    companies,
    jobs,
    applications,
    notifications,
    messaging,
    uploads,
    events,
    courses,
    moderation,
    bookmarks,
    communities,
    projects,
    search,
  };
}
