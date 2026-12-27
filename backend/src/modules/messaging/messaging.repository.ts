import { ConversationType, Prisma, type PrismaClient } from "@prisma/client";
import type {
  ConversationRecord,
  MessageRecord,
  MessagingRepository,
  SendMessageInput,
} from "./messaging.types";

const MESSAGE_INCLUDE = {
  sender: {
    select: {
      id: true,
      username: true,
      displayName: true,
      avatarKey: true,
    },
  },
  attachments: true,
} as const;

const CONVERSATION_INCLUDE = {
  members: {
    include: {
      user: {
        select: {
          id: true,
          username: true,
          displayName: true,
          avatarKey: true,
        },
      },
    },
  },
  messages: {
    where: { deletedAt: null },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 1,
    include: MESSAGE_INCLUDE,
  },
} satisfies Prisma.ConversationInclude;

type MessageRow = Prisma.MessageGetPayload<{ include: typeof MESSAGE_INCLUDE }>;
type ConversationRow = Prisma.ConversationGetPayload<{
  include: typeof CONVERSATION_INCLUDE;
}>;

function mapMessage(row: MessageRow): MessageRecord {
  return {
    id: row.id,
    conversationId: row.conversationId,
    senderId: row.senderId,
    body: row.body,
    clientMessageId: row.clientMessageId,
    createdAt: row.createdAt,
    editedAt: row.editedAt,
    deletedAt: row.deletedAt,
    sender: row.sender,
    attachments: row.attachments.map((a) => ({
      id: a.id,
      s3Key: a.s3Key,
      mediaType: a.mediaType,
      sizeBytes: Number(a.sizeBytes),
      createdAt: a.createdAt,
    })),
  };
}

function mapConversation(row: ConversationRow): ConversationRecord {
  const latest = row.messages[0];
  return {
    id: row.id,
    type: row.type,
    directPairKey: row.directPairKey,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    members: row.members.map((m) => ({
      userId: m.userId,
      joinedAt: m.joinedAt,
      lastReadAt: m.lastReadAt,
      user: m.user,
    })),
    lastMessage: latest ? mapMessage(latest) : null,
  };
}

export class PrismaMessagingRepository implements MessagingRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async getOrCreateDirectConversation(
    userA: string,
    userB: string,
    pairKey: string,
  ): Promise<ConversationRecord> {
    const existing = await this.prisma.conversation.findUnique({
      where: { directPairKey: pairKey },
      include: CONVERSATION_INCLUDE,
    });
    if (existing) {
      return mapConversation(existing);
    }

    try {
      const created = await this.prisma.conversation.create({
        data: {
          type: ConversationType.DIRECT,
          directPairKey: pairKey,
          members: {
            create: [{ userId: userA }, { userId: userB }],
          },
        },
        include: CONVERSATION_INCLUDE,
      });
      return mapConversation(created);
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        const retry = await this.prisma.conversation.findUnique({
          where: { directPairKey: pairKey },
          include: CONVERSATION_INCLUDE,
        });
        if (retry) return mapConversation(retry);
      }
      throw err;
    }
  }

  async createGroupConversation(memberIds: string[]): Promise<ConversationRecord> {
    const created = await this.prisma.conversation.create({
      data: {
        type: ConversationType.GROUP,
        members: {
          create: memberIds.map((userId) => ({ userId })),
        },
      },
      include: CONVERSATION_INCLUDE,
    });
    return mapConversation(created);
  }

  async findConversationById(conversationId: string): Promise<ConversationRecord | null> {
    const row = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      include: CONVERSATION_INCLUDE,
    });
    return row ? mapConversation(row) : null;
  }

  async isMember(conversationId: string, userId: string): Promise<boolean> {
    const member = await this.prisma.conversationMember.findUnique({
      where: {
        conversationId_userId: { conversationId, userId },
      },
      select: { userId: true },
    });
    return Boolean(member);
  }

  async listConversationsForUser(options: {
    userId: string;
    limit: number;
    cursor?: { updatedAt: Date; id: string };
  }): Promise<ConversationRecord[]> {
    const rows = await this.prisma.conversation.findMany({
      where: {
        members: {
          some: { userId: options.userId },
        },
        ...(options.cursor
          ? {
              OR: [
                { updatedAt: { lt: options.cursor.updatedAt } },
                { updatedAt: options.cursor.updatedAt, id: { lt: options.cursor.id } },
              ],
            }
          : {}),
      },
      orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
      take: options.limit + 1,
      include: CONVERSATION_INCLUDE,
    });

    return rows.map(mapConversation);
  }

  async sendMessage(
    conversationId: string,
    senderId: string,
    input: SendMessageInput,
  ): Promise<{ message: MessageRecord; deduplicated: boolean }> {
    if (input.clientMessageId) {
      const existing = await this.prisma.message.findFirst({
        where: {
          conversationId,
          senderId,
          clientMessageId: input.clientMessageId,
          deletedAt: null,
        },
        include: MESSAGE_INCLUDE,
      });
      if (existing) {
        return { message: mapMessage(existing), deduplicated: true };
      }
    }

    try {
      const created = await this.prisma.$transaction(async (tx) => {
        const message = await tx.message.create({
          data: {
            conversationId,
            senderId,
            body: input.body,
            clientMessageId: input.clientMessageId ?? null,
            ...(input.attachments && input.attachments.length > 0
              ? {
                  attachments: {
                    create: input.attachments.map((a) => ({
                      ownerId: senderId,
                      s3Key: a.s3Key,
                      mediaType: a.mediaType,
                      sizeBytes: BigInt(a.sizeBytes),
                    })),
                  },
                }
              : {}),
          },
          include: MESSAGE_INCLUDE,
        });

        await tx.conversation.update({
          where: { id: conversationId },
          data: { updatedAt: new Date() },
        });

        return message;
      });

      return { message: mapMessage(created), deduplicated: false };
    } catch (err) {
      if (
        input.clientMessageId &&
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === "P2002"
      ) {
        const existing = await this.prisma.message.findFirst({
          where: {
            conversationId,
            senderId,
            clientMessageId: input.clientMessageId,
          },
          include: MESSAGE_INCLUDE,
        });
        if (existing) {
          return { message: mapMessage(existing), deduplicated: true };
        }
      }
      throw err;
    }
  }

  async listMessages(options: {
    conversationId: string;
    limit: number;
    cursor?: { createdAt: Date; id: string };
  }): Promise<MessageRecord[]> {
    const rows = await this.prisma.message.findMany({
      where: {
        conversationId: options.conversationId,
        deletedAt: null,
        ...(options.cursor
          ? {
              OR: [
                { createdAt: { lt: options.cursor.createdAt } },
                { createdAt: options.cursor.createdAt, id: { lt: options.cursor.id } },
              ],
            }
          : {}),
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: options.limit + 1,
      include: MESSAGE_INCLUDE,
    });

    return rows.map(mapMessage);
  }

  async markConversationRead(
    conversationId: string,
    userId: string,
    readAt: Date,
  ): Promise<Date> {
    await this.prisma.conversationMember.update({
      where: {
        conversationId_userId: { conversationId, userId },
      },
      data: { lastReadAt: readAt },
    });
    return readAt;
  }

  async findMessageById(messageId: string): Promise<MessageRecord | null> {
    const row = await this.prisma.message.findFirst({
      where: { id: messageId, deletedAt: null },
      include: MESSAGE_INCLUDE,
    });
    return row ? mapMessage(row) : null;
  }

  async editMessage(messageId: string, body: string): Promise<MessageRecord> {
    const updated = await this.prisma.message.update({
      where: { id: messageId },
      data: {
        body,
        editedAt: new Date(),
      },
      include: MESSAGE_INCLUDE,
    });
    return mapMessage(updated);
  }

  async softDeleteMessage(messageId: string): Promise<void> {
    await this.prisma.message.update({
      where: { id: messageId },
      data: { deletedAt: new Date() },
    });
  }
}
