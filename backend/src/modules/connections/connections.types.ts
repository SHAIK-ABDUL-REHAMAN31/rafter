import type { ConnectionStatus } from "@prisma/client";

export interface ConnectionProfileSummary {
  id: string;
  username: string;
  displayName: string;
  headline: string;
  avatarKey: string | null;
}

export interface ConnectionRecord {
  id: string;
  requesterId: string;
  recipientId: string;
  pairKey: string;
  status: ConnectionStatus;
  createdAt: Date;
  updatedAt: Date;
  requester: ConnectionProfileSummary;
  recipient: ConnectionProfileSummary;
}

export interface ConnectionRequestDto {
  id: string;
  requesterId: string;
  recipientId: string;
  status: ConnectionStatus;
  requester: ConnectionProfileSummary;
  recipient: ConnectionProfileSummary;
  createdAt: string;
  updatedAt: string;
}

export interface ConnectionPeerDto {
  connectionId: string;
  connectedAt: string;
  user: ConnectionProfileSummary;
}

export interface ConnectionRepository {
  findById(requestId: string): Promise<ConnectionRecord | null>;
  findByPairKey(pairKey: string): Promise<ConnectionRecord | null>;
  createOrReopenRequest(
    requesterId: string,
    recipientId: string,
    pairKey: string,
  ): Promise<ConnectionRecord>;
  updateStatus(
    requestId: string,
    expectedStatus: ConnectionStatus,
    nextStatus: ConnectionStatus,
  ): Promise<ConnectionRecord | null>;
  listIncomingRequests(options: {
    userId: string;
    blockedUserIds: string[];
    limit: number;
    cursor?: { createdAt: Date; id: string };
  }): Promise<ConnectionRecord[]>;
  listOutgoingRequests(options: {
    userId: string;
    blockedUserIds: string[];
    limit: number;
    cursor?: { createdAt: Date; id: string };
  }): Promise<ConnectionRecord[]>;
  listAcceptedConnections(options: {
    userId: string;
    blockedUserIds: string[];
    limit: number;
    cursor?: { createdAt: Date; id: string };
  }): Promise<ConnectionRecord[]>;
  disconnectOrCancelPair(
    pairKey: string,
    actorId: string,
  ): Promise<ConnectionRecord | null>;
}
