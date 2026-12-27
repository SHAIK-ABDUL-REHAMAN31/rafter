import { ConnectionStatus, Prisma, type PrismaClient } from "@prisma/client";
import { Errors } from "../../utils/errors";
import type { ConnectionRecord, ConnectionRepository } from "./connections.types";

const CONNECTION_INCLUDE = {
  requester: {
    select: {
      id: true,
      username: true,
      displayName: true,
      headline: true,
      avatarKey: true,
    },
  },
  recipient: {
    select: {
      id: true,
      username: true,
      displayName: true,
      headline: true,
      avatarKey: true,
    },
  },
} as const;

export function buildCanonicalPairKey(userA: string, userB: string): string {
  return [userA, userB].sort().join(":");
}

export class PrismaConnectionRepository implements ConnectionRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(requestId: string): Promise<ConnectionRecord | null> {
    return this.prisma.connection.findUnique({
      where: { id: requestId },
      include: CONNECTION_INCLUDE,
    });
  }

  async findByPairKey(pairKey: string): Promise<ConnectionRecord | null> {
    return this.prisma.connection.findUnique({
      where: { pairKey },
      include: CONNECTION_INCLUDE,
    });
  }

  async createOrReopenRequest(
    requesterId: string,
    recipientId: string,
    pairKey: string,
  ): Promise<ConnectionRecord> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const existing = await tx.connection.findUnique({
          where: { pairKey },
          include: CONNECTION_INCLUDE,
        });

        if (!existing) {
          return tx.connection.create({
            data: {
              requesterId,
              recipientId,
              pairKey,
              status: ConnectionStatus.PENDING,
            },
            include: CONNECTION_INCLUDE,
          });
        }

        if (existing.status === ConnectionStatus.ACCEPTED) {
          throw Errors.conflict("Users are already connected");
        }
        if (existing.status === ConnectionStatus.PENDING) {
          throw Errors.conflict("A connection request already exists between these users");
        }

        return tx.connection.update({
          where: { id: existing.id },
          data: {
            requesterId,
            recipientId,
            status: ConnectionStatus.PENDING,
          },
          include: CONNECTION_INCLUDE,
        });
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        throw Errors.conflict("A connection request already exists between these users");
      }
      throw err;
    }
  }

  async updateStatus(
    requestId: string,
    expectedStatus: ConnectionStatus,
    nextStatus: ConnectionStatus,
  ): Promise<ConnectionRecord | null> {
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.connection.updateMany({
        where: { id: requestId, status: expectedStatus },
        data: { status: nextStatus },
      });

      if (updated.count === 0) {
        return null;
      }

      return tx.connection.findUnique({
        where: { id: requestId },
        include: CONNECTION_INCLUDE,
      });
    });
  }

  async listIncomingRequests(options: {
    userId: string;
    blockedUserIds: string[];
    limit: number;
    cursor?: { createdAt: Date; id: string };
  }): Promise<ConnectionRecord[]> {
    return this.prisma.connection.findMany({
      where: {
        recipientId: options.userId,
        status: ConnectionStatus.PENDING,
        requester: {
          isActive: true,
          ...(options.blockedUserIds.length > 0
            ? { id: { notIn: options.blockedUserIds } }
            : {}),
        },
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
      include: CONNECTION_INCLUDE,
    });
  }

  async listOutgoingRequests(options: {
    userId: string;
    blockedUserIds: string[];
    limit: number;
    cursor?: { createdAt: Date; id: string };
  }): Promise<ConnectionRecord[]> {
    return this.prisma.connection.findMany({
      where: {
        requesterId: options.userId,
        status: ConnectionStatus.PENDING,
        recipient: {
          isActive: true,
          ...(options.blockedUserIds.length > 0
            ? { id: { notIn: options.blockedUserIds } }
            : {}),
        },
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
      include: CONNECTION_INCLUDE,
    });
  }

  async listAcceptedConnections(options: {
    userId: string;
    blockedUserIds: string[];
    limit: number;
    cursor?: { createdAt: Date; id: string };
  }): Promise<ConnectionRecord[]> {
    return this.prisma.connection.findMany({
      where: {
        status: ConnectionStatus.ACCEPTED,
        OR: [
          {
            requesterId: options.userId,
            recipient: {
              isActive: true,
              ...(options.blockedUserIds.length > 0
                ? { id: { notIn: options.blockedUserIds } }
                : {}),
            },
          },
          {
            recipientId: options.userId,
            requester: {
              isActive: true,
              ...(options.blockedUserIds.length > 0
                ? { id: { notIn: options.blockedUserIds } }
                : {}),
            },
          },
        ],
        ...(options.cursor
          ? {
              AND: [
                {
                  OR: [
                    { createdAt: { lt: options.cursor.createdAt } },
                    { createdAt: options.cursor.createdAt, id: { lt: options.cursor.id } },
                  ],
                },
              ],
            }
          : {}),
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: options.limit + 1,
      include: CONNECTION_INCLUDE,
    });
  }

  async disconnectOrCancelPair(
    pairKey: string,
    actorId: string,
  ): Promise<ConnectionRecord | null> {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.connection.findUnique({
        where: { pairKey },
        include: CONNECTION_INCLUDE,
      });
      if (!existing) return null;

      if (existing.status === ConnectionStatus.ACCEPTED) {
        return tx.connection.update({
          where: { id: existing.id },
          data: { status: ConnectionStatus.CANCELLED },
          include: CONNECTION_INCLUDE,
        });
      }

      if (
        existing.status === ConnectionStatus.PENDING &&
        existing.requesterId === actorId
      ) {
        return tx.connection.update({
          where: { id: existing.id },
          data: { status: ConnectionStatus.CANCELLED },
          include: CONNECTION_INCLUDE,
        });
      }

      return null;
    });
  }
}
