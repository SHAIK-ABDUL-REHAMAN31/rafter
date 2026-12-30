import { ConnectionStatus, Prisma, type PrismaClient, type UserRole } from "@prisma/client";
import { Errors } from "../../utils/errors";
import type {
  ProfileRecord,
  ProfileRepository,
  UpdateProfileInput,
  UpdateSettingsInput,
  UserSettingsRecord,
} from "./profiles.types";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function toSettingsRecord(row: {
  userId: string;
  emailNotifications: boolean;
  pushNotifications: boolean;
  privacySettings: Prisma.JsonValue;
  createdAt: Date;
  updatedAt: Date;
}): UserSettingsRecord {
  const privacy =
    row.privacySettings &&
    typeof row.privacySettings === "object" &&
    !Array.isArray(row.privacySettings)
      ? (row.privacySettings as Record<string, boolean | string>)
      : {};

  return {
    userId: row.userId,
    emailNotifications: row.emailNotifications,
    pushNotifications: row.pushNotifications,
    privacySettings: privacy,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function buildDefaultUsername(userId: string, email?: string): string {
  const local = email
    ?.split("@")[0]
    ?.toLowerCase()
    .replace(/[^a-z0-9._-]/g, "")
    .slice(0, 16);
  const suffix = userId.replace(/-/g, "").slice(0, 8).toLowerCase();
  const base = local && local.length >= 2 ? local : "rafter";
  return `${base}_${suffix}`.slice(0, 30);
}

function buildDefaultDisplayName(email?: string): string {
  const local = email?.split("@")[0]?.trim();
  return local && local.length > 0 ? local.slice(0, 80) : "Rafter Builder";
}

export class PrismaProfileRepository implements ProfileRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findRoleAndStatusById(
    userId: string,
  ): Promise<{ role: UserRole; isActive: boolean } | null> {
    return this.prisma.profile.findUnique({
      where: { id: userId },
      select: { role: true, isActive: true },
    });
  }

  async findById(id: string): Promise<ProfileRecord | null> {
    return this.prisma.profile.findUnique({ where: { id } });
  }

  async findByUsername(username: string): Promise<ProfileRecord | null> {
    return this.prisma.profile.findUnique({ where: { username } });
  }

  async findByIdentifier(usernameOrId: string): Promise<ProfileRecord | null> {
    if (UUID_REGEX.test(usernameOrId)) {
      const byId = await this.findById(usernameOrId);
      if (byId) return byId;
    }
    return this.findByUsername(usernameOrId.toLowerCase());
  }

  async ensureProfile(
    userId: string,
    email?: string,
  ): Promise<{ profile: ProfileRecord; settings: UserSettingsRecord }> {
    return this.prisma.$transaction(async (tx) => {
      let profile = await tx.profile.findUnique({ where: { id: userId } });
      if (!profile) {
        profile = await tx.profile.create({
          data: {
            id: userId,
            username: buildDefaultUsername(userId, email),
            displayName: buildDefaultDisplayName(email),
          },
        });
      }

      let settings = await tx.userSettings.findUnique({ where: { userId } });
      if (!settings) {
        settings = await tx.userSettings.create({
          data: { userId },
        });
      }

      return {
        profile,
        settings: toSettingsRecord(settings),
      };
    });
  }

  async getSettings(userId: string): Promise<UserSettingsRecord | null> {
    const row = await this.prisma.userSettings.findUnique({ where: { userId } });
    return row ? toSettingsRecord(row) : null;
  }

  async updateProfile(userId: string, input: UpdateProfileInput): Promise<ProfileRecord> {
    try {
      return await this.prisma.profile.update({
        where: { id: userId },
        data: {
          ...(input.username !== undefined ? { username: input.username } : {}),
          ...(input.displayName !== undefined ? { displayName: input.displayName } : {}),
          ...(input.headline !== undefined ? { headline: input.headline } : {}),
          ...(input.bio !== undefined ? { bio: input.bio } : {}),
          ...(input.skills !== undefined ? { skills: input.skills } : {}),
          ...(input.onboardedAt !== undefined ? { onboardedAt: input.onboardedAt } : {}),
          ...(input.avatarKey !== undefined ? { avatarKey: input.avatarKey } : {}),
          ...(input.coverKey !== undefined ? { coverKey: input.coverKey } : {}),
          ...(input.location !== undefined ? { location: input.location } : {}),
          ...(input.websiteUrl !== undefined ? { websiteUrl: input.websiteUrl } : {}),
          ...(input.profileVisibility !== undefined
            ? { profileVisibility: input.profileVisibility }
            : {}),
        },
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        throw Errors.conflict("Username is already taken");
      }
      throw err;
    }
  }

  async updateSettings(userId: string, input: UpdateSettingsInput): Promise<UserSettingsRecord> {
    const row = await this.prisma.userSettings.upsert({
      where: { userId },
      create: {
        userId,
        emailNotifications: input.emailNotifications ?? true,
        pushNotifications: input.pushNotifications ?? true,
        privacySettings: (input.privacySettings ?? {}) as Prisma.InputJsonValue,
      },
      update: {
        ...(input.emailNotifications !== undefined
          ? { emailNotifications: input.emailNotifications }
          : {}),
        ...(input.pushNotifications !== undefined
          ? { pushNotifications: input.pushNotifications }
          : {}),
        ...(input.privacySettings !== undefined
          ? { privacySettings: input.privacySettings as Prisma.InputJsonValue }
          : {}),
      },
    });

    return toSettingsRecord(row);
  }

  async isUsernameTaken(username: string, excludeUserId?: string): Promise<boolean> {
    const existing = await this.prisma.profile.findUnique({
      where: { username },
      select: { id: true },
    });
    if (!existing) return false;
    return existing.id !== excludeUserId;
  }

  async isBlockedBetween(userA: string, userB: string): Promise<boolean> {
    const count = await this.prisma.block.count({
      where: {
        OR: [
          { blockerId: userA, blockedId: userB },
          { blockerId: userB, blockedId: userA },
        ],
      },
    });
    return count > 0;
  }

  async areConnected(userA: string, userB: string): Promise<boolean> {
    if (userA === userB) return true;
    const count = await this.prisma.connection.count({
      where: {
        status: ConnectionStatus.ACCEPTED,
        OR: [
          { requesterId: userA, recipientId: userB },
          { requesterId: userB, recipientId: userA },
        ],
      },
    });
    return count > 0;
  }

  async getAcceptedConnectionIds(userId: string): Promise<string[]> {
    const rows = await this.prisma.connection.findMany({
      where: {
        status: ConnectionStatus.ACCEPTED,
        OR: [{ requesterId: userId }, { recipientId: userId }],
      },
      select: { requesterId: true, recipientId: true },
    });
    return rows.map((row) =>
      row.requesterId === userId ? row.recipientId : row.requesterId,
    );
  }

  async getBlockedUserIds(userId: string): Promise<string[]> {
    const rows = await this.prisma.block.findMany({
      where: {
        OR: [{ blockerId: userId }, { blockedId: userId }],
      },
      select: { blockerId: true, blockedId: true },
    });
    return rows.map((row) =>
      row.blockerId === userId ? row.blockedId : row.blockerId,
    );
  }

  async listSuggestions(options: {
    excludeUserIds: string[];
    limit: number;
  }): Promise<ProfileRecord[]> {
    return this.prisma.profile.findMany({
      where: {
        isActive: true,
        profileVisibility: "PUBLIC",
        ...(options.excludeUserIds.length > 0
          ? { id: { notIn: options.excludeUserIds } }
          : {}),
      },
      orderBy: [{ isVerified: "desc" }, { createdAt: "desc" }],
      take: options.limit,
    });
  }
}
