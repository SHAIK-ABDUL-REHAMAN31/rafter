import { CommunityRole, Prisma, type PrismaClient } from "@prisma/client";
import { Errors } from "../../utils/errors";
import type {
  CommunityRecord,
  CommunityRepository,
  CreateCommunityInput,
  UpdateCommunityInput,
} from "./communities.types";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type CommunityRow = Prisma.CommunityGetPayload<{
  include: {
    members: {
      select: { userId: true; role: true };
    };
  };
}>;

function mapRow(row: CommunityRow, viewerId?: string): CommunityRecord {
  const viewerMembership = viewerId
    ? row.members.find((m) => m.userId === viewerId)
    : undefined;
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    category: row.category,
    coverKey: row.coverKey,
    avatarKey: row.avatarKey,
    createdBy: row.createdBy,
    isPrivate: row.isPrivate,
    memberCount: row.memberCount,
    viewerRole: viewerMembership?.role ?? null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function buildInclude(viewerId?: string) {
  return {
    members: viewerId
      ? {
          where: { userId: viewerId },
          select: { userId: true, role: true },
        }
      : {
          where: { userId: "00000000-0000-0000-0000-000000000000" },
          select: { userId: true, role: true },
        },
  } satisfies Prisma.CommunityInclude;
}

export class PrismaCommunityRepository implements CommunityRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async createCommunity(
    creatorId: string,
    input: CreateCommunityInput & { slug: string },
  ): Promise<CommunityRecord> {
    try {
      const created = await this.prisma.community.create({
        data: {
          name: input.name,
          slug: input.slug,
          description: input.description ?? "",
          category: input.category ?? "general",
          isPrivate: input.isPrivate ?? false,
          createdBy: creatorId,
          memberCount: 1,
          members: {
            create: {
              userId: creatorId,
              role: CommunityRole.ADMIN,
            },
          },
        },
        include: buildInclude(creatorId),
      });
      return mapRow(created, creatorId);
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        throw Errors.conflict("A community with this slug already exists");
      }
      throw err;
    }
  }

  async findByIdentifier(idOrSlug: string, viewerId?: string): Promise<CommunityRecord | null> {
    const where = UUID_REGEX.test(idOrSlug)
      ? { id: idOrSlug }
      : { slug: idOrSlug.toLowerCase() };
    const row = await this.prisma.community.findUnique({
      where,
      include: buildInclude(viewerId),
    });
    return row ? mapRow(row, viewerId) : null;
  }

  async listCommunities(options: {
    viewerId?: string;
    q?: string;
    category?: string;
    limit: number;
    cursor?: { createdAt: Date; id: string };
  }): Promise<CommunityRecord[]> {
    const { viewerId, q, category, limit, cursor } = options;
    const rows = await this.prisma.community.findMany({
      where: {
        ...(category ? { category: { equals: category, mode: "insensitive" } } : {}),
        ...(q
          ? {
              OR: [
                { name: { contains: q, mode: "insensitive" } },
                { description: { contains: q, mode: "insensitive" } },
                { category: { contains: q, mode: "insensitive" } },
              ],
            }
          : {}),
        ...(cursor
          ? {
              OR: [
                { createdAt: { lt: cursor.createdAt } },
                { createdAt: cursor.createdAt, id: { lt: cursor.id } },
              ],
            }
          : {}),
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: limit + 1,
      include: buildInclude(viewerId),
    });
    return rows.map((row) => mapRow(row, viewerId));
  }

  async updateCommunity(
    id: string,
    input: UpdateCommunityInput,
    viewerId?: string,
  ): Promise<CommunityRecord> {
    const updated = await this.prisma.community.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.category !== undefined ? { category: input.category } : {}),
        ...(input.isPrivate !== undefined ? { isPrivate: input.isPrivate } : {}),
        ...(input.coverKey !== undefined ? { coverKey: input.coverKey } : {}),
        ...(input.avatarKey !== undefined ? { avatarKey: input.avatarKey } : {}),
      },
      include: buildInclude(viewerId),
    });
    return mapRow(updated, viewerId);
  }

  async joinCommunity(communityId: string, userId: string): Promise<CommunityRecord> {
    const updated = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.communityMember.findUnique({
        where: { communityId_userId: { communityId, userId } },
      });
      if (!existing) {
        await tx.communityMember.create({
          data: { communityId, userId, role: CommunityRole.MEMBER },
        });
        await tx.community.update({
          where: { id: communityId },
          data: { memberCount: { increment: 1 } },
        });
      }
      return tx.community.findUniqueOrThrow({
        where: { id: communityId },
        include: buildInclude(userId),
      });
    });
    return mapRow(updated, userId);
  }

  async leaveCommunity(communityId: string, userId: string): Promise<CommunityRecord> {
    const updated = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.communityMember.findUnique({
        where: { communityId_userId: { communityId, userId } },
      });
      if (existing) {
        await tx.communityMember.delete({
          where: { communityId_userId: { communityId, userId } },
        });
        const community = await tx.community.findUniqueOrThrow({ where: { id: communityId } });
        await tx.community.update({
          where: { id: communityId },
          data: { memberCount: Math.max(0, community.memberCount - 1) },
        });
      }
      return tx.community.findUniqueOrThrow({
        where: { id: communityId },
        include: buildInclude(userId),
      });
    });
    return mapRow(updated, userId);
  }

  async isMember(communityId: string, userId: string): Promise<boolean> {
    const count = await this.prisma.communityMember.count({
      where: { communityId, userId },
    });
    return count > 0;
  }
}
