import { apiFetch } from "./client";
import type {
  ApiItemResponse,
  BlockDto,
  BookmarkDto,
  BookmarkEntityType,
  CommentDto,
  CommunityDto,
  ConnectionDto,
  ConversationDto,
  CourseDto,
  CreatePostPayload,
  EmploymentType,
  EventDto,
  JobApplicationDto,
  JobDto,
  MessageDto,
  MyProfileDto,
  NotificationDto,
  PaginatedResponse,
  PaginationParams,
  PollDto,
  PostDto,
  PostVisibility,
  PresignUploadResponse,
  ProjectDto,
  ProjectStatus,
  PublicProfileDto,
  ReactionType,
  ReportTargetType,
  UnifiedSearchResultDto,
  UpdateProfilePayload,
  UpdateSettingsPayload,
  UploadPurpose,
  WorkplaceType,
} from "./types";

export const rafterApi = {
  profiles: {
    getMe: () => apiFetch<ApiItemResponse<MyProfileDto>>("/me"),
    updateMe: (payload: UpdateProfilePayload) =>
      apiFetch<ApiItemResponse<MyProfileDto>>("/me", {
        method: "PATCH",
        body: payload,
      }),
    updateSettings: (payload: UpdateSettingsPayload) =>
      apiFetch<ApiItemResponse<MyProfileDto["settings"]>>("/me/settings", {
        method: "PATCH",
        body: payload,
      }),
    getByUsername: (username: string) =>
      apiFetch<ApiItemResponse<PublicProfileDto>>(
        `/profiles/${encodeURIComponent(username)}`,
        { requireAuth: false },
      ),
    getPosts: (username: string, params?: PaginationParams) =>
      apiFetch<PaginatedResponse<PostDto>>(
        `/profiles/${encodeURIComponent(username)}/posts`,
        {
          requireAuth: false,
          query: { limit: params?.limit, cursor: params?.cursor },
        },
      ),
    checkUsername: (username: string) =>
      apiFetch<ApiItemResponse<{ username: string; available: boolean }>>(
        "/profiles/check-username",
        { query: { username } },
      ),
    suggestions: (limit = 5) =>
      apiFetch<ApiItemResponse<PublicProfileDto[]>>("/profiles/suggestions", {
        query: { limit },
      }),
  },

  feed: {
    list: (params?: PaginationParams) =>
      apiFetch<PaginatedResponse<PostDto>>("/feed", {
        query: { limit: params?.limit, cursor: params?.cursor },
      }),
  },

  posts: {
    create: (payload: CreatePostPayload) =>
      apiFetch<ApiItemResponse<PostDto>>("/posts", {
        method: "POST",
        body: { visibility: "PUBLIC", ...payload },
      }),
    getById: (postId: string) =>
      apiFetch<ApiItemResponse<PostDto>>(`/posts/${encodeURIComponent(postId)}`, {
        requireAuth: false,
      }),
    update: (postId: string, payload: { body?: string; visibility?: PostVisibility }) =>
      apiFetch<ApiItemResponse<PostDto>>(`/posts/${encodeURIComponent(postId)}`, {
        method: "PATCH",
        body: payload,
      }),
    delete: (postId: string) =>
      apiFetch<void>(`/posts/${encodeURIComponent(postId)}`, { method: "DELETE" }),
    react: (postId: string, reactionType: ReactionType = "LIKE") =>
      apiFetch<ApiItemResponse<{ postId: string; reactionType: ReactionType }>>(
        `/posts/${encodeURIComponent(postId)}/reaction`,
        { method: "PUT", body: { reactionType } },
      ),
    removeReaction: (postId: string) =>
      apiFetch<void>(`/posts/${encodeURIComponent(postId)}/reaction`, {
        method: "DELETE",
      }),
    votePoll: (postId: string, optionId: string) =>
      apiFetch<ApiItemResponse<PollDto>>(
        `/posts/${encodeURIComponent(postId)}/poll/vote`,
        { method: "PUT", body: { optionId } },
      ),
  },

  comments: {
    list: (postId: string, params?: PaginationParams) =>
      apiFetch<PaginatedResponse<CommentDto>>(
        `/posts/${encodeURIComponent(postId)}/comments`,
        {
          requireAuth: false,
          query: { limit: params?.limit, cursor: params?.cursor },
        },
      ),
    create: (postId: string, body: string, parentCommentId?: string) =>
      apiFetch<ApiItemResponse<CommentDto>>(
        `/posts/${encodeURIComponent(postId)}/comments`,
        {
          method: "POST",
          body: parentCommentId ? { body, parentCommentId } : { body },
        },
      ),
    update: (commentId: string, body: string) =>
      apiFetch<ApiItemResponse<CommentDto>>(
        `/comments/${encodeURIComponent(commentId)}`,
        { method: "PATCH", body: { body } },
      ),
    delete: (commentId: string) =>
      apiFetch<void>(`/comments/${encodeURIComponent(commentId)}`, {
        method: "DELETE",
      }),
  },

  connections: {
    list: (params?: PaginationParams) =>
      apiFetch<PaginatedResponse<ConnectionDto>>("/connections", {
        query: { limit: params?.limit, cursor: params?.cursor },
      }),
    listIncoming: (params?: PaginationParams) =>
      apiFetch<PaginatedResponse<ConnectionDto>>("/connections/requests/incoming", {
        query: { limit: params?.limit, cursor: params?.cursor },
      }),
    listOutgoing: (params?: PaginationParams) =>
      apiFetch<PaginatedResponse<ConnectionDto>>("/connections/requests/outgoing", {
        query: { limit: params?.limit, cursor: params?.cursor },
      }),
    sendRequest: (recipientId: string) =>
      apiFetch<ApiItemResponse<ConnectionDto>>("/connections/requests", {
        method: "POST",
        body: { recipientId },
      }),
    accept: (requestId: string) =>
      apiFetch<ApiItemResponse<ConnectionDto>>(
        `/connections/requests/${encodeURIComponent(requestId)}/accept`,
        { method: "POST" },
      ),
    reject: (requestId: string) =>
      apiFetch<ApiItemResponse<ConnectionDto>>(
        `/connections/requests/${encodeURIComponent(requestId)}/reject`,
        { method: "POST" },
      ),
    disconnect: (userId: string) =>
      apiFetch<void>(`/connections/${encodeURIComponent(userId)}`, {
        method: "DELETE",
      }),
  },

  bookmarks: {
    list: (params?: PaginationParams & { entityType?: BookmarkEntityType }) =>
      apiFetch<PaginatedResponse<BookmarkDto>>("/bookmarks", {
        query: {
          limit: params?.limit,
          cursor: params?.cursor,
          entityType: params?.entityType,
        },
      }),
    save: (entityType: BookmarkEntityType, entityId: string) =>
      apiFetch<ApiItemResponse<BookmarkDto>>("/bookmarks", {
        method: "PUT",
        body: { entityType, entityId },
      }),
    remove: (entityType: BookmarkEntityType, entityId: string) =>
      apiFetch<void>(
        `/bookmarks/${encodeURIComponent(entityType)}/${encodeURIComponent(entityId)}`,
        { method: "DELETE" },
      ),
  },

  communities: {
    list: (params?: PaginationParams & { q?: string; category?: string }) =>
      apiFetch<PaginatedResponse<CommunityDto>>("/communities", {
        requireAuth: false,
        query: {
          limit: params?.limit,
          cursor: params?.cursor,
          q: params?.q,
          category: params?.category,
        },
      }),
    getById: (idOrSlug: string) =>
      apiFetch<ApiItemResponse<CommunityDto>>(
        `/communities/${encodeURIComponent(idOrSlug)}`,
        { requireAuth: false },
      ),
    create: (payload: {
      name: string;
      slug?: string;
      description?: string;
      category?: string;
      isPrivate?: boolean;
    }) =>
      apiFetch<ApiItemResponse<CommunityDto>>("/communities", {
        method: "POST",
        body: payload,
      }),
    join: (idOrSlug: string) =>
      apiFetch<ApiItemResponse<CommunityDto>>(
        `/communities/${encodeURIComponent(idOrSlug)}/join`,
        { method: "POST" },
      ),
    leave: (idOrSlug: string) =>
      apiFetch<ApiItemResponse<CommunityDto>>(
        `/communities/${encodeURIComponent(idOrSlug)}/leave`,
        { method: "DELETE" },
      ),
    listPosts: (idOrSlug: string, params?: PaginationParams) =>
      apiFetch<PaginatedResponse<PostDto>>(
        `/communities/${encodeURIComponent(idOrSlug)}/posts`,
        {
          requireAuth: false,
          query: { limit: params?.limit, cursor: params?.cursor },
        },
      ),
  },

  projects: {
    list: (params?: PaginationParams & { q?: string; status?: ProjectStatus }) =>
      apiFetch<PaginatedResponse<ProjectDto>>("/projects", {
        requireAuth: false,
        query: {
          limit: params?.limit,
          cursor: params?.cursor,
          q: params?.q,
          status: params?.status,
        },
      }),
    getById: (idOrSlug: string) =>
      apiFetch<ApiItemResponse<ProjectDto>>(
        `/projects/${encodeURIComponent(idOrSlug)}`,
        { requireAuth: false },
      ),
    create: (payload: {
      title: string;
      description?: string;
      status?: ProjectStatus;
      repoUrl?: string | null;
      demoUrl?: string | null;
      skills?: string[];
    }) =>
      apiFetch<ApiItemResponse<ProjectDto>>("/projects", {
        method: "POST",
        body: payload,
      }),
    requestJoin: (idOrSlug: string) =>
      apiFetch<ApiItemResponse<ProjectDto>>(
        `/projects/${encodeURIComponent(idOrSlug)}/request-join`,
        { method: "POST" },
      ),
  },

  search: {
    query: (
      q: string,
      type: UnifiedSearchResultDto["type"] = "all",
      limit = 10,
      signal?: AbortSignal,
    ) =>
      apiFetch<ApiItemResponse<UnifiedSearchResultDto>>("/search", {
        requireAuth: false,
        query: { q, type, limit },
        signal,
      }),
  },

  notifications: {
    list: (params?: PaginationParams & { unreadOnly?: boolean }) =>
      apiFetch<PaginatedResponse<NotificationDto>>("/notifications", {
        query: {
          limit: params?.limit,
          cursor: params?.cursor,
          unreadOnly: params?.unreadOnly,
        },
      }),
    markRead: (notificationId: string) =>
      apiFetch<ApiItemResponse<NotificationDto>>(
        `/notifications/${encodeURIComponent(notificationId)}/read`,
        { method: "PATCH" },
      ),
    markAllRead: () =>
      apiFetch<ApiItemResponse<{ markedCount: number }>>("/notifications/read-all", {
        method: "POST",
      }),
  },

  messaging: {
    listConversations: (params?: PaginationParams) =>
      apiFetch<PaginatedResponse<ConversationDto>>("/conversations", {
        query: { limit: params?.limit, cursor: params?.cursor },
      }),
    createOrGetConversation: (participantIds: string[]) =>
      apiFetch<ApiItemResponse<ConversationDto>>("/conversations", {
        method: "POST",
        body: { participantIds },
      }),
    listMessages: (conversationId: string, params?: PaginationParams) =>
      apiFetch<PaginatedResponse<MessageDto>>(
        `/conversations/${encodeURIComponent(conversationId)}/messages`,
        { query: { limit: params?.limit, cursor: params?.cursor } },
      ),
    sendMessage: (
      conversationId: string,
      body: string,
      clientMessageId?: string,
      attachments?: Array<{ s3Key: string; mediaType: string; sizeBytes: number }>,
    ) =>
      apiFetch<ApiItemResponse<MessageDto>>(
        `/conversations/${encodeURIComponent(conversationId)}/messages`,
        {
          method: "POST",
          body: {
            body,
            ...(clientMessageId ? { clientMessageId } : {}),
            ...(attachments && attachments.length > 0 ? { attachments } : {}),
          },
        },
      ),
    editMessage: (messageId: string, body: string) =>
      apiFetch<ApiItemResponse<MessageDto>>(
        `/messages/${encodeURIComponent(messageId)}`,
        { method: "PATCH", body: { body } },
      ),
    deleteMessage: (messageId: string) =>
      apiFetch<void>(`/messages/${encodeURIComponent(messageId)}`, {
        method: "DELETE",
      }),
    markRead: (conversationId: string, readAt?: string) =>
      apiFetch<ApiItemResponse<{ lastReadAt: string }>>(
        `/conversations/${encodeURIComponent(conversationId)}/read`,
        { method: "POST", body: readAt ? { readAt } : {} },
      ),
  },

  uploads: {
    presign: (payload: {
      purpose: UploadPurpose;
      fileName: string;
      mimeType: string;
      sizeBytes: number;
    }) =>
      apiFetch<ApiItemResponse<PresignUploadResponse>>("/uploads/presign", {
        method: "POST",
        body: payload,
      }),
    complete: (uploadId: string) =>
      apiFetch<ApiItemResponse<{ id: string; s3Key: string; status: string }>>(
        "/uploads/complete",
        { method: "POST", body: { uploadId } },
      ),
    getDownloadUrl: (uploadId: string) =>
      apiFetch<ApiItemResponse<{ downloadUrl: string; expiresInSeconds: number }>>(
        `/uploads/${encodeURIComponent(uploadId)}/download-url`,
      ),
    delete: (uploadId: string) =>
      apiFetch<void>(`/uploads/${encodeURIComponent(uploadId)}`, {
        method: "DELETE",
      }),
  },

  jobs: {
    list: (
      params?: PaginationParams & {
        q?: string;
        location?: string;
        workplaceType?: WorkplaceType;
        employmentType?: EmploymentType;
        companyId?: string;
      },
    ) =>
      apiFetch<PaginatedResponse<JobDto>>("/jobs", {
        requireAuth: false,
        query: {
          limit: params?.limit,
          cursor: params?.cursor,
          q: params?.q,
          location: params?.location,
          workplaceType: params?.workplaceType,
          employmentType: params?.employmentType,
          companyId: params?.companyId,
        },
      }),
    getById: (jobId: string) =>
      apiFetch<ApiItemResponse<JobDto>>(`/jobs/${encodeURIComponent(jobId)}`, {
        requireAuth: false,
      }),
    apply: (jobId: string, payload: { resumeKey?: string | null; coverLetter?: string | null }) =>
      apiFetch<ApiItemResponse<JobApplicationDto>>(
        `/jobs/${encodeURIComponent(jobId)}/applications`,
        { method: "POST", body: payload },
      ),
    report: (jobId: string, reason: string) =>
      apiFetch<ApiItemResponse<{ id: string }>>(
        `/jobs/${encodeURIComponent(jobId)}/report`,
        { method: "POST", body: { reason } },
      ),
  },

  applications: {
    listMine: (params?: PaginationParams) =>
      apiFetch<PaginatedResponse<JobApplicationDto>>("/applications/me", {
        query: { limit: params?.limit, cursor: params?.cursor },
      }),
  },

  events: {
    list: (params?: PaginationParams & { q?: string }) =>
      apiFetch<PaginatedResponse<EventDto>>("/events", {
        requireAuth: false,
        query: { limit: params?.limit, cursor: params?.cursor, q: params?.q },
      }),
    getById: (eventId: string) =>
      apiFetch<ApiItemResponse<EventDto>>(`/events/${encodeURIComponent(eventId)}`, {
        requireAuth: false,
      }),
    register: (eventId: string) =>
      apiFetch<ApiItemResponse<{ eventId: string; status: string }>>(
        `/events/${encodeURIComponent(eventId)}/registrations`,
        { method: "POST" },
      ),
    unregister: (eventId: string) =>
      apiFetch<void>(`/events/${encodeURIComponent(eventId)}/registrations`, {
        method: "DELETE",
      }),
  },

  courses: {
    list: (
      params?: PaginationParams & { q?: string; category?: string; level?: string },
    ) =>
      apiFetch<PaginatedResponse<CourseDto>>("/courses", {
        requireAuth: false,
        query: {
          limit: params?.limit,
          cursor: params?.cursor,
          q: params?.q,
          category: params?.category,
          level: params?.level,
        },
      }),
    getById: (courseId: string) =>
      apiFetch<ApiItemResponse<CourseDto>>(`/courses/${encodeURIComponent(courseId)}`, {
        requireAuth: false,
      }),
  },

  moderation: {
    listBlocks: () => apiFetch<ApiItemResponse<BlockDto[]>>("/blocks"),
    blockUser: (userId: string) =>
      apiFetch<ApiItemResponse<{ blockedId: string }>>(
        `/blocks/${encodeURIComponent(userId)}`,
        { method: "POST" },
      ),
    unblockUser: (userId: string) =>
      apiFetch<void>(`/blocks/${encodeURIComponent(userId)}`, { method: "DELETE" }),
    createReport: (payload: {
      targetType: ReportTargetType;
      targetId: string;
      reason: string;
    }) =>
      apiFetch<ApiItemResponse<{ id: string; status: string }>>("/reports", {
        method: "POST",
        body: payload,
      }),
    deactivateMe: () =>
      apiFetch<void>("/me/deactivate", { method: "POST" }),
    admin: {
      listReports: (params?: PaginationParams & { status?: string }) =>
        apiFetch<
          PaginatedResponse<{
            id: string;
            targetType: string;
            targetId: string;
            reason: string;
            status: string;
            createdAt: string;
            reporter?: { username: string; displayName: string };
          }>
        >("/admin/reports", {
          query: {
            limit: params?.limit,
            cursor: params?.cursor,
            status: params?.status,
          },
        }),
      updateReport: (reportId: string, status: "REVIEWING" | "RESOLVED" | "DISMISSED") =>
        apiFetch<ApiItemResponse<{ id: string; status: string }>>(
          `/admin/reports/${encodeURIComponent(reportId)}`,
          { method: "PATCH", body: { status } },
        ),
      listAuditEvents: (params?: PaginationParams & { action?: string }) =>
        apiFetch<
          PaginatedResponse<{
            id: string;
            actorId: string | null;
            action: string;
            targetType: string;
            targetId: string | null;
            createdAt: string;
          }>
        >("/admin/audit-events", {
          query: {
            limit: params?.limit,
            cursor: params?.cursor,
            action: params?.action,
          },
        }),
    },
  },
};
