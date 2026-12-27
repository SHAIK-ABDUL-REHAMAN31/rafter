import { Prisma, type PrismaClient } from "@prisma/client";
import type {
  CreateNotificationInput,
  ListNotificationsOptions,
  NotificationRecord,
  NotificationRepository,
} from "./notifications.types";

const NOTIFICATION_INCLUDE = {
  actor: {
    select: {
      id: true,
      username: true,
      displayName: true,
      avatarKey: true,
    },
  },
} as const;

type NotificationRow = Prisma.NotificationGetPayload<{
  include: typeof NOTIFICATION_INCLUDE;
}>;

function toRecord(row: NotificationRow): NotificationRecord {
  const payload =
    row.payload && typeof row.payload === "object" && !Array.isArray(row.payload)
      ? (row.payload as Record<string, string | number | boolean | null>)
      : {};

  return {
    id: row.id,
    recipientId: row.recipientId,
    actorId: row.actorId,
    type: row.type,
    entityType: row.entityType,
    entityId: row.entityId,
    dedupeKey: row.dedupeKey,
    payload,
    readAt: row.readAt,
    createdAt: row.createdAt,
    actor: row.actor,
  };
}

export class PrismaNotificationRepository implements NotificationRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async createOrDeduplicate(input: CreateNotificationInput): Promise<NotificationRecord> {
    const safePayload = (input.payload ?? {}) as Prisma.InputJsonValue;

    if (input.dedupeKey) {
      const row = await this.prisma.notification.upsert({
        where: {
          recipientId_dedupeKey: {
            recipientId: input.recipientId,
            dedupeKey: input.dedupeKey,
          },
        },
        create: {
          recipientId: input.recipientId,
          actorId: input.actorId ?? null,
          type: input.type,
          entityType: input.entityType,
          entityId: input.entityId ?? null,
          dedupeKey: input.dedupeKey,
          payload: safePayload,
        },
        update: {},
        include: NOTIFICATION_INCLUDE,
      });
      return toRecord(row);
    }

    const row = await this.prisma.notification.create({
      data: {
        recipientId: input.recipientId,
        actorId: input.actorId ?? null,
        type: input.type,
        entityType: input.entityType,
        entityId: input.entityId ?? null,
        payload: safePayload,
      },
      include: NOTIFICATION_INCLUDE,
    });

    return toRecord(row);
  }

  async listForRecipient(options: ListNotificationsOptions): Promise<{
    rows: NotificationRecord[];
    unreadCount: number;
  }> {
    const [rows, unreadCount] = await Promise.all([
      this.prisma.notification.findMany({
        where: {
          recipientId: options.recipientId,
          ...(options.unreadOnly ? { readAt: null } : {}),
          ...(options.cursor
            ? {
                OR: [
                  { createdAt: { lt: options.cursor.createdAt } },
                  {
                    createdAt: options.cursor.createdAt,
                    id: { lt: options.cursor.id },
                  },
                ],
              }
            : {}),
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: options.limit + 1,
        include: NOTIFICATION_INCLUDE,
      }),
      this.prisma.notification.count({
        where: {
          recipientId: options.recipientId,
          readAt: null,
        },
      }),
    ]);

    return {
      rows: rows.map(toRecord),
      unreadCount,
    };
  }

  async markRead(
    notificationId: string,
    recipientId: string,
  ): Promise<NotificationRecord | null> {
    const existing = await this.prisma.notification.findFirst({
      where: { id: notificationId, recipientId },
      include: NOTIFICATION_INCLUDE,
    });
    if (!existing) return null;

    if (existing.readAt) {
      return toRecord(existing);
    }

    const updated = await this.prisma.notification.update({
      where: { id: notificationId },
      data: { readAt: new Date() },
      include: NOTIFICATION_INCLUDE,
    });
    return toRecord(updated);
  }

  async markAllRead(recipientId: string): Promise<number> {
    const res = await this.prisma.notification.updateMany({
      where: { recipientId, readAt: null },
      data: { readAt: new Date() },
    });
    return res.count;
  }
}
