import { apiFetch } from "./client";
import type {
  ApiItemResponse,
  ConversationDto,
  CourseDto,
  CreatePostPayload,
  EventDto,
  JobDto,
  MessageDto,
  MyProfileDto,
  NotificationDto,
  PaginatedResponse,
  PaginationParams,
  PostDto,
  PublicProfileDto,
  ReactionType,
  ReportTargetType,
  UpdateProfilePayload,
} from "./types";

export const rafterApi = {
  profiles: {
    getMe: () => apiFetch<ApiItemResponse<MyProfileDto>>("/me"),
    updateMe: (payload: UpdateProfilePayload) =>
      apiFetch<ApiItemResponse<MyProfileDto>>("/me", {
        method: "PATCH",
        body: payload,
      }),
    getByUsername: (username: string) =>
      apiFetch<ApiItemResponse<PublicProfileDto>>(`/profiles/${encodeURIComponent(username)}`, {
        requireAuth: false,
      }),
    checkUsername: (username: string) =>
      apiFetch<ApiItemResponse<{ username: string; available: boolean }>>(
        "/profiles/check-username",
        { query: { username } },
      ),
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
      apiFetch<ApiItemResponse<PostDto>>(`/posts/${encodeURIComponent(postId)}`),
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
    listMessages: (conversationId: string, params?: PaginationParams) =>
      apiFetch<PaginatedResponse<MessageDto>>(
        `/conversations/${encodeURIComponent(conversationId)}/messages`,
        { query: { limit: params?.limit, cursor: params?.cursor } },
      ),
    sendMessage: (conversationId: string, body: string, clientMessageId?: string) =>
      apiFetch<ApiItemResponse<MessageDto>>(
        `/conversations/${encodeURIComponent(conversationId)}/messages`,
        {
          method: "POST",
          body: clientMessageId ? { body, clientMessageId } : { body },
        },
      ),
    markRead: (conversationId: string, readAt?: string) =>
      apiFetch<ApiItemResponse<{ lastReadAt: string }>>(
        `/conversations/${encodeURIComponent(conversationId)}/read`,
        { method: "POST", body: readAt ? { readAt } : {} },
      ),
  },

  jobs: {
    list: (params?: PaginationParams) =>
      apiFetch<PaginatedResponse<JobDto>>("/jobs", {
        requireAuth: false,
        query: { limit: params?.limit, cursor: params?.cursor },
      }),
    getById: (jobId: string) =>
      apiFetch<ApiItemResponse<JobDto>>(`/jobs/${encodeURIComponent(jobId)}`, {
        requireAuth: false,
      }),
  },

  events: {
    list: (params?: PaginationParams) =>
      apiFetch<PaginatedResponse<EventDto>>("/events", {
        requireAuth: false,
        query: { limit: params?.limit, cursor: params?.cursor },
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
    list: (params?: PaginationParams) =>
      apiFetch<PaginatedResponse<CourseDto>>("/courses", {
        requireAuth: false,
        query: { limit: params?.limit, cursor: params?.cursor },
      }),
  },

  moderation: {
    listBlocks: () => apiFetch<ApiItemResponse<Array<{ blockedId: string }>>>("/blocks"),
    blockUser: (userId: string) =>
      apiFetch<ApiItemResponse<{ blockedId: string }>>(`/blocks/${encodeURIComponent(userId)}`, {
        method: "POST",
      }),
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
  },
};
