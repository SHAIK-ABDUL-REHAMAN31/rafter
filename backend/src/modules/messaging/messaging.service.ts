import { ConversationType } from "@prisma/client";
import {
  requireAuthenticatedUser,
  requireNotBlocked,
  requireResourceOwner,
} from "../../core/policies/authorization";
import type { AuthenticatedUser } from "../../types/express";
import { Errors } from "../../utils/errors";
import {
  buildPaginatedResult,
  decodeCursor,
  encodeCursor,
  type PaginatedResult,
} from "../../utils/pagination";
import { buildCanonicalPairKey } from "../connections/connections.repository";
import type { NotificationService } from "../notifications/notifications.service";
import type { ProfileRepository } from "../profiles/profiles.types";
import type {
  ConversationDto,
  ConversationRecord,
  MessageDto,
  MessageRecord,
  MessagingRepository,
  SendMessageInput,
} from "./messaging.types";

function toMessageDto(record: MessageRecord): MessageDto {
  return {
    id: record.id,
    conversationId: record.conversationId,
    senderId: record.senderId,
    sender: record.sender,
    body: record.body,
    clientMessageId: record.clientMessageId,
    attachments: record.attachments.map((a) => ({
      id: a.id,
      s3Key: a.s3Key,
      mediaType: a.mediaType,
      sizeBytes: a.sizeBytes,
    })),
    createdAt: record.createdAt.toISOString(),
    editedAt: record.editedAt ? record.editedAt.toISOString() : null,
  };
}

function toConversationDto(record: ConversationRecord, viewerId: string): ConversationDto {
  const selfMember = record.members.find((m) => m.userId === viewerId);
  return {
    id: record.id,
    type: record.type,
    participants: record.members.map((m) => m.user),
    lastReadAt: selfMember?.lastReadAt ? selfMember.lastReadAt.toISOString() : null,
    lastMessage: record.lastMessage ? toMessageDto(record.lastMessage) : null,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

export class MessagingService {
  constructor(
    private readonly messagingRepo: MessagingRepository,
    private readonly profileRepo: ProfileRepository,
    private readonly notificationService?: NotificationService,
  ) {}

  async createOrGetConversation(
    authUser: AuthenticatedUser | undefined,
    participantIds: string[],
  ): Promise<ConversationDto> {
    const user = requireAuthenticatedUser(authUser);
    await this.profileRepo.ensureProfile(user.id, user.email);

    const uniqueOthers = Array.from(
      new Set(participantIds.filter((id) => id !== user.id)),
    );
    if (uniqueOthers.length === 0) {
      throw Errors.badRequest("At least one other participant is required");
    }

    for (const otherId of uniqueOthers) {
      const profile = await this.profileRepo.findById(otherId);
      if (!profile || !profile.isActive) {
        throw Errors.notFound("Participant profile not found");
      }
      await requireNotBlocked(this.profileRepo, user.id, otherId);
    }

    if (uniqueOthers.length === 1) {
      const peerId = uniqueOthers[0]!;
      const pairKey = buildCanonicalPairKey(user.id, peerId);
      const convo = await this.messagingRepo.getOrCreateDirectConversation(
        user.id,
        peerId,
        pairKey,
      );
      return toConversationDto(convo, user.id);
    }

    const convo = await this.messagingRepo.createGroupConversation([
      user.id,
      ...uniqueOthers,
    ]);
    return toConversationDto(convo, user.id);
  }

  async listConversations(
    authUser: AuthenticatedUser | undefined,
    pagination: { limit: number; cursor?: string },
  ): Promise<PaginatedResult<ConversationDto>> {
    const user = requireAuthenticatedUser(authUser);
    const cursor = pagination.cursor ? decodeCursor(pagination.cursor) : undefined;

    const rows = await this.messagingRepo.listConversationsForUser({
      userId: user.id,
      limit: pagination.limit,
      cursor: cursor ? { updatedAt: cursor.createdAt, id: cursor.id } : undefined,
    });

    const hasMore = rows.length > pagination.limit;
    const sliced = hasMore ? rows.slice(0, pagination.limit) : rows;
    const last = sliced.at(-1);

    return {
      data: sliced.map((row) => toConversationDto(row, user.id)),
      page: {
        nextCursor: hasMore && last ? encodeCursor(last.updatedAt, last.id) : null,
        hasMore,
      },
    };
  }

  private async assertConversationMember(
    conversationId: string,
    userId: string,
  ): Promise<ConversationRecord> {
    const convo = await this.messagingRepo.findConversationById(conversationId);
    if (!convo) {
      throw Errors.notFound("Conversation not found");
    }

    const isMember = convo.members.some((m) => m.userId === userId);
    if (!isMember) {
      throw Errors.forbidden("You are not a member of this conversation");
    }

    return convo;
  }

  async listMessages(
    conversationId: string,
    authUser: AuthenticatedUser | undefined,
    pagination: { limit: number; cursor?: string },
  ): Promise<PaginatedResult<MessageDto>> {
    const user = requireAuthenticatedUser(authUser);
    await this.assertConversationMember(conversationId, user.id);

    const cursor = pagination.cursor ? decodeCursor(pagination.cursor) : undefined;
    const rows = await this.messagingRepo.listMessages({
      conversationId,
      limit: pagination.limit,
      cursor,
    });

    const pageResult = buildPaginatedResult(rows, pagination.limit);
    return {
      data: pageResult.data.map(toMessageDto),
      page: pageResult.page,
    };
  }

  async sendMessage(
    conversationId: string,
    authUser: AuthenticatedUser | undefined,
    input: SendMessageInput,
  ): Promise<{ message: MessageDto; deduplicated: boolean }> {
    const user = requireAuthenticatedUser(authUser);
    const convo = await this.assertConversationMember(conversationId, user.id);

    if (convo.type === ConversationType.DIRECT) {
      const peer = convo.members.find((m) => m.userId !== user.id);
      if (peer) {
        await requireNotBlocked(this.profileRepo, user.id, peer.userId);
      }
    }

    if (input.attachments) {
      for (const attachment of input.attachments) {
        if (!attachment.s3Key.startsWith(`uploads/message_attachment/${user.id}/`)) {
          throw Errors.forbidden("Attachment key does not belong to sender");
        }
      }
    }

    const { message, deduplicated } = await this.messagingRepo.sendMessage(
      conversationId,
      user.id,
      input,
    );

    if (!deduplicated && this.notificationService) {
      for (const member of convo.members) {
        if (member.userId === user.id) continue;
        // Never include private message body inside notification payloads.
        await this.notificationService.notify({
          recipientId: member.userId,
          actorId: user.id,
          type: "DIRECT_MESSAGE",
          entityType: "conversation",
          entityId: conversationId,
          dedupeKey: `dm:${message.id}:${member.userId}`,
          payload: { conversationId },
        });
      }
    }

    return { message: toMessageDto(message), deduplicated };
  }

  async markRead(
    conversationId: string,
    authUser: AuthenticatedUser | undefined,
    readAtIso?: string,
  ): Promise<{ conversationId: string; lastReadAt: string }> {
    const user = requireAuthenticatedUser(authUser);
    await this.assertConversationMember(conversationId, user.id);
    const readAt = readAtIso ? new Date(readAtIso) : new Date();
    const persisted = await this.messagingRepo.markConversationRead(
      conversationId,
      user.id,
      readAt,
    );
    return {
      conversationId,
      lastReadAt: persisted.toISOString(),
    };
  }

  async editMessage(
    messageId: string,
    authUser: AuthenticatedUser | undefined,
    body: string,
  ): Promise<MessageDto> {
    const user = requireAuthenticatedUser(authUser);
    const existing = await this.messagingRepo.findMessageById(messageId);
    if (!existing || existing.deletedAt !== null) {
      throw Errors.notFound("Message not found");
    }

    await this.assertConversationMember(existing.conversationId, user.id);
    requireResourceOwner(user, existing.senderId);

    const updated = await this.messagingRepo.editMessage(messageId, body);
    return toMessageDto(updated);
  }

  async deleteMessage(
    messageId: string,
    authUser: AuthenticatedUser | undefined,
  ): Promise<void> {
    const user = requireAuthenticatedUser(authUser);
    const existing = await this.messagingRepo.findMessageById(messageId);
    if (!existing || existing.deletedAt !== null) {
      throw Errors.notFound("Message not found");
    }

    await this.assertConversationMember(existing.conversationId, user.id);
    requireResourceOwner(user, existing.senderId, true);

    await this.messagingRepo.softDeleteMessage(messageId);
  }
}
