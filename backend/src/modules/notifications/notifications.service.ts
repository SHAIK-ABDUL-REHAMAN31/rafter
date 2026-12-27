import { requireAuthenticatedUser } from "../../core/policies/authorization";
import type { EmailDispatcher } from "../../integrations/email/email.service";
import type { AuthenticatedUser } from "../../types/express";
import { Errors } from "../../utils/errors";
import {
  buildPaginatedResult,
  decodeCursor,
  type PaginatedResult,
} from "../../utils/pagination";
import type { ProfileRepository } from "../profiles/profiles.types";
import type {
  CreateNotificationInput,
  NotificationDto,
  NotificationRecord,
  NotificationRepository,
} from "./notifications.types";

function toDto(record: NotificationRecord): NotificationDto {
  return {
    id: record.id,
    recipientId: record.recipientId,
    actorId: record.actorId,
    actor: record.actor,
    type: record.type,
    entityType: record.entityType,
    entityId: record.entityId,
    payload: record.payload,
    readAt: record.readAt ? record.readAt.toISOString() : null,
    createdAt: record.createdAt.toISOString(),
  };
}

export class NotificationService {
  constructor(
    private readonly repo: NotificationRepository,
    private readonly profileRepo: ProfileRepository,
    private readonly emailDispatcher?: EmailDispatcher,
  ) {}

  /**
   * Creates an in-app notification safely (skips self-notifications, deduplicates retries,
   * and respects user settings).
   */
  async notify(input: CreateNotificationInput): Promise<NotificationDto | null> {
    if (input.actorId && input.actorId === input.recipientId) {
      return null;
    }

    const settings = await this.profileRepo.getSettings(input.recipientId);
    if (settings && !settings.pushNotifications && !settings.emailNotifications) {
      return null;
    }

    const record = await this.repo.createOrDeduplicate(input);

    if (
      this.emailDispatcher &&
      settings?.emailNotifications &&
      (input.type === "CONNECTION_REQUEST" ||
        input.type === "CONNECTION_ACCEPTED" ||
        input.type === "JOB_APPLICATION_RECEIVED" ||
        input.type === "APPLICATION_STATUS_CHANGED")
    ) {
      const templateMap = {
        CONNECTION_REQUEST: "CONNECTION_REQUEST",
        CONNECTION_ACCEPTED: "CONNECTION_ACCEPTED",
        JOB_APPLICATION_RECEIVED: "JOB_APPLICATION",
        APPLICATION_STATUS_CHANGED: "APPLICATION_STATUS",
      } as const;

      void this.emailDispatcher
        .enqueue({
          toUserId: input.recipientId,
          template: templateMap[input.type],
          subject: `RAFTER update: ${input.type.toLowerCase().replace(/_/g, " ")}`,
          variables: { entityId: input.entityId ?? "" },
        })
        .catch(() => undefined);
    }

    return toDto(record);
  }

  async listNotifications(
    authUser: AuthenticatedUser | undefined,
    options: { limit: number; cursor?: string; unreadOnly?: boolean },
  ): Promise<PaginatedResult<NotificationDto> & { unreadCount: number }> {
    const user = requireAuthenticatedUser(authUser);
    const cursor = options.cursor ? decodeCursor(options.cursor) : undefined;

    const { rows, unreadCount } = await this.repo.listForRecipient({
      recipientId: user.id,
      unreadOnly: options.unreadOnly,
      limit: options.limit,
      cursor,
    });

    const paginated = buildPaginatedResult(rows, options.limit);
    return {
      data: paginated.data.map(toDto),
      page: paginated.page,
      unreadCount,
    };
  }

  async markRead(
    notificationId: string,
    authUser: AuthenticatedUser | undefined,
  ): Promise<NotificationDto> {
    const user = requireAuthenticatedUser(authUser);
    const updated = await this.repo.markRead(notificationId, user.id);
    if (!updated) {
      throw Errors.notFound("Notification not found");
    }
    return toDto(updated);
  }

  async markAllRead(
    authUser: AuthenticatedUser | undefined,
  ): Promise<{ markedCount: number }> {
    const user = requireAuthenticatedUser(authUser);
    const markedCount = await this.repo.markAllRead(user.id);
    return { markedCount };
  }
}
