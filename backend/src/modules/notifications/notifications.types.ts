export type NotificationType =
  | "CONNECTION_REQUEST"
  | "CONNECTION_ACCEPTED"
  | "POST_COMMENT"
  | "POST_REACTION"
  | "JOB_APPLICATION_RECEIVED"
  | "APPLICATION_STATUS_CHANGED"
  | "DIRECT_MESSAGE";

export interface NotificationActorSummary {
  id: string;
  username: string;
  displayName: string;
  avatarKey: string | null;
}

export interface NotificationRecord {
  id: string;
  recipientId: string;
  actorId: string | null;
  type: string;
  entityType: string;
  entityId: string | null;
  dedupeKey: string | null;
  payload: Record<string, string | number | boolean | null>;
  readAt: Date | null;
  createdAt: Date;
  actor: NotificationActorSummary | null;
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

export interface CreateNotificationInput {
  recipientId: string;
  actorId?: string | null;
  type: NotificationType;
  entityType: string;
  entityId?: string | null;
  dedupeKey?: string;
  payload?: Record<string, string | number | boolean | null>;
}

export interface ListNotificationsOptions {
  recipientId: string;
  unreadOnly?: boolean;
  limit: number;
  cursor?: { createdAt: Date; id: string };
}

export interface NotificationRepository {
  createOrDeduplicate(input: CreateNotificationInput): Promise<NotificationRecord>;
  listForRecipient(options: ListNotificationsOptions): Promise<{
    rows: NotificationRecord[];
    unreadCount: number;
  }>;
  markRead(notificationId: string, recipientId: string): Promise<NotificationRecord | null>;
  markAllRead(recipientId: string): Promise<number>;
}
