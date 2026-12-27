import type { ConversationType } from "@prisma/client";

export interface ConversationParticipantSummary {
  id: string;
  username: string;
  displayName: string;
  avatarKey: string | null;
}

export interface MessageAttachmentRecord {
  id: string;
  s3Key: string;
  mediaType: string;
  sizeBytes: number;
  createdAt: Date;
}

export interface MessageRecord {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  clientMessageId: string | null;
  createdAt: Date;
  editedAt: Date | null;
  deletedAt: Date | null;
  sender: ConversationParticipantSummary;
  attachments: MessageAttachmentRecord[];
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

export interface ConversationRecord {
  id: string;
  type: ConversationType;
  directPairKey: string | null;
  createdAt: Date;
  updatedAt: Date;
  members: Array<{
    userId: string;
    joinedAt: Date;
    lastReadAt: Date | null;
    user: ConversationParticipantSummary;
  }>;
  lastMessage: MessageRecord | null;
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

export interface SendMessageAttachmentInput {
  s3Key: string;
  mediaType: string;
  sizeBytes: number;
}

export interface SendMessageInput {
  body: string;
  clientMessageId?: string;
  attachments?: SendMessageAttachmentInput[];
}

export interface MessagingRepository {
  getOrCreateDirectConversation(
    userA: string,
    userB: string,
    pairKey: string,
  ): Promise<ConversationRecord>;
  createGroupConversation(memberIds: string[]): Promise<ConversationRecord>;
  findConversationById(conversationId: string): Promise<ConversationRecord | null>;
  isMember(conversationId: string, userId: string): Promise<boolean>;
  listConversationsForUser(options: {
    userId: string;
    limit: number;
    cursor?: { updatedAt: Date; id: string };
  }): Promise<ConversationRecord[]>;
  sendMessage(
    conversationId: string,
    senderId: string,
    input: SendMessageInput,
  ): Promise<{ message: MessageRecord; deduplicated: boolean }>;
  listMessages(options: {
    conversationId: string;
    limit: number;
    cursor?: { createdAt: Date; id: string };
  }): Promise<MessageRecord[]>;
  markConversationRead(
    conversationId: string,
    userId: string,
    readAt: Date,
  ): Promise<Date>;
  findMessageById(messageId: string): Promise<MessageRecord | null>;
  editMessage(messageId: string, body: string): Promise<MessageRecord>;
  softDeleteMessage(messageId: string): Promise<void>;
}
