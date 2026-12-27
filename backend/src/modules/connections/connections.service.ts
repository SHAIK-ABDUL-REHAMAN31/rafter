import { ConnectionStatus } from "@prisma/client";
import {
  requireAuthenticatedUser,
  requireNotBlocked,
} from "../../core/policies/authorization";
import type { AuthenticatedUser } from "../../types/express";
import { Errors } from "../../utils/errors";
import {
  buildPaginatedResult,
  decodeCursor,
  encodeCursor,
  type PaginatedResult,
} from "../../utils/pagination";
import type { NotificationService } from "../notifications/notifications.service";
import type { ProfileRepository } from "../profiles/profiles.types";
import { buildCanonicalPairKey } from "./connections.repository";
import type {
  ConnectionPeerDto,
  ConnectionRecord,
  ConnectionRepository,
  ConnectionRequestDto,
} from "./connections.types";

function toRequestDto(row: ConnectionRecord): ConnectionRequestDto {
  return {
    id: row.id,
    requesterId: row.requesterId,
    recipientId: row.recipientId,
    status: row.status,
    requester: row.requester,
    recipient: row.recipient,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export class ConnectionService {
  constructor(
    private readonly connectionRepo: ConnectionRepository,
    private readonly profileRepo: ProfileRepository,
    private readonly notificationService?: NotificationService,
  ) {}

  async sendRequest(
    authUser: AuthenticatedUser | undefined,
    recipientId: string,
  ): Promise<ConnectionRequestDto> {
    const user = requireAuthenticatedUser(authUser);
    if (user.id === recipientId) {
      throw Errors.badRequest("You cannot send a connection request to yourself");
    }

    await this.profileRepo.ensureProfile(user.id, user.email);
    const recipient = await this.profileRepo.findById(recipientId);
    if (!recipient || !recipient.isActive) {
      throw Errors.notFound("Recipient profile not found");
    }

    await requireNotBlocked(this.profileRepo, user.id, recipientId);

    const pairKey = buildCanonicalPairKey(user.id, recipientId);
    const created = await this.connectionRepo.createOrReopenRequest(
      user.id,
      recipientId,
      pairKey,
    );

    if (this.notificationService) {
      await this.notificationService.notify({
        recipientId,
        actorId: user.id,
        type: "CONNECTION_REQUEST",
        entityType: "connection",
        entityId: created.id,
        dedupeKey: `conn_req:${created.id}:${created.updatedAt.toISOString()}`,
        payload: { requesterId: user.id },
      });
    }

    return toRequestDto(created);
  }

  async listIncoming(
    authUser: AuthenticatedUser | undefined,
    pagination: { limit: number; cursor?: string },
  ): Promise<PaginatedResult<ConnectionRequestDto>> {
    const user = requireAuthenticatedUser(authUser);
    const cursor = pagination.cursor ? decodeCursor(pagination.cursor) : undefined;
    const blockedUserIds = await this.profileRepo.getBlockedUserIds(user.id);

    const rows = await this.connectionRepo.listIncomingRequests({
      userId: user.id,
      blockedUserIds,
      limit: pagination.limit,
      cursor,
    });

    const pageResult = buildPaginatedResult(rows, pagination.limit);
    return {
      data: pageResult.data.map(toRequestDto),
      page: pageResult.page,
    };
  }

  async listOutgoing(
    authUser: AuthenticatedUser | undefined,
    pagination: { limit: number; cursor?: string },
  ): Promise<PaginatedResult<ConnectionRequestDto>> {
    const user = requireAuthenticatedUser(authUser);
    const cursor = pagination.cursor ? decodeCursor(pagination.cursor) : undefined;
    const blockedUserIds = await this.profileRepo.getBlockedUserIds(user.id);

    const rows = await this.connectionRepo.listOutgoingRequests({
      userId: user.id,
      blockedUserIds,
      limit: pagination.limit,
      cursor,
    });

    const pageResult = buildPaginatedResult(rows, pagination.limit);
    return {
      data: pageResult.data.map(toRequestDto),
      page: pageResult.page,
    };
  }

  async acceptRequest(
    requestId: string,
    authUser: AuthenticatedUser | undefined,
  ): Promise<ConnectionRequestDto> {
    const user = requireAuthenticatedUser(authUser);
    const existing = await this.connectionRepo.findById(requestId);
    if (!existing) {
      throw Errors.notFound("Connection request not found");
    }

    if (existing.recipientId !== user.id) {
      throw Errors.forbidden("Only the recipient can accept this connection request");
    }

    await requireNotBlocked(this.profileRepo, user.id, existing.requesterId);

    if (existing.status !== ConnectionStatus.PENDING) {
      throw Errors.conflict(`Cannot accept a request in ${existing.status} state`);
    }

    const updated = await this.connectionRepo.updateStatus(
      requestId,
      ConnectionStatus.PENDING,
      ConnectionStatus.ACCEPTED,
    );
    if (!updated) {
      throw Errors.conflict("Connection request is no longer pending");
    }

    if (this.notificationService) {
      await this.notificationService.notify({
        recipientId: updated.requesterId,
        actorId: user.id,
        type: "CONNECTION_ACCEPTED",
        entityType: "connection",
        entityId: updated.id,
        dedupeKey: `conn_acc:${updated.id}:${updated.updatedAt.toISOString()}`,
        payload: { acceptedBy: user.id },
      });
    }

    return toRequestDto(updated);
  }

  async rejectRequest(
    requestId: string,
    authUser: AuthenticatedUser | undefined,
  ): Promise<ConnectionRequestDto> {
    const user = requireAuthenticatedUser(authUser);
    const existing = await this.connectionRepo.findById(requestId);
    if (!existing) {
      throw Errors.notFound("Connection request not found");
    }

    if (existing.recipientId !== user.id) {
      throw Errors.forbidden("Only the recipient can reject this connection request");
    }

    if (existing.status !== ConnectionStatus.PENDING) {
      throw Errors.conflict(`Cannot reject a request in ${existing.status} state`);
    }

    const updated = await this.connectionRepo.updateStatus(
      requestId,
      ConnectionStatus.PENDING,
      ConnectionStatus.REJECTED,
    );
    if (!updated) {
      throw Errors.conflict("Connection request is no longer pending");
    }

    return toRequestDto(updated);
  }

  async disconnect(
    targetUserId: string,
    authUser: AuthenticatedUser | undefined,
  ): Promise<void> {
    const user = requireAuthenticatedUser(authUser);
    if (user.id === targetUserId) {
      throw Errors.badRequest("Cannot disconnect from yourself");
    }

    const pairKey = buildCanonicalPairKey(user.id, targetUserId);
    const updated = await this.connectionRepo.disconnectOrCancelPair(pairKey, user.id);
    if (!updated) {
      throw Errors.notFound("Active connection or outgoing request not found");
    }
  }

  async listConnections(
    authUser: AuthenticatedUser | undefined,
    pagination: { limit: number; cursor?: string },
  ): Promise<PaginatedResult<ConnectionPeerDto>> {
    const user = requireAuthenticatedUser(authUser);
    const cursor = pagination.cursor ? decodeCursor(pagination.cursor) : undefined;
    const blockedUserIds = await this.profileRepo.getBlockedUserIds(user.id);

    const rows = await this.connectionRepo.listAcceptedConnections({
      userId: user.id,
      blockedUserIds,
      limit: pagination.limit,
      cursor,
    });

    const hasMore = rows.length > pagination.limit;
    const sliced = hasMore ? rows.slice(0, pagination.limit) : rows;
    const last = sliced.at(-1);

    return {
      data: sliced.map((row) => ({
        connectionId: row.id,
        connectedAt: row.updatedAt.toISOString(),
        user: row.requesterId === user.id ? row.recipient : row.requester,
      })),
      page: {
        nextCursor: hasMore && last ? encodeCursor(last.createdAt, last.id) : null,
        hasMore,
      },
    };
  }
}
