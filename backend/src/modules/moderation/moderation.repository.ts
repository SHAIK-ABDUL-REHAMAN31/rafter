import { Prisma, type PrismaClient, type ReportStatus } from "@prisma/client";
import type {
  AuditEventRecord,
  BlockRecord,
  ModerationRepository,
  ReportRecord,
} from "./moderation.types";

const USER_SUMMARY_SELECT = {
  id: true,
  username: true,
  displayName: true,
  avatarKey: true,
} as const;

function toMetadata(
  value: Prisma.JsonValue,
): Record<string, string | number | boolean | null> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, string | number | boolean | null>;
  }
  return {};
}

export class PrismaModerationRepository implements ModerationRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async blockUser(blockerId: string, blockedId: string): Promise<BlockRecord> {
    return this.prisma.block.upsert({
      where: { blockerId_blockedId: { blockerId, blockedId } },
      create: { blockerId, blockedId },
      update: {},
      include: { blocked: { select: USER_SUMMARY_SELECT } },
    });
  }

  async unblockUser(blockerId: string, blockedId: string): Promise<boolean> {
    const res = await this.prisma.block.deleteMany({
      where: { blockerId, blockedId },
    });
    return res.count > 0;
  }

  async listBlocks(blockerId: string): Promise<BlockRecord[]> {
    return this.prisma.block.findMany({
      where: { blockerId },
      orderBy: { createdAt: "desc" },
      include: { blocked: { select: USER_SUMMARY_SELECT } },
    });
  }

  async createReport(input: {
    reporterId: string;
    targetType: string;
    targetId: string;
    reason: string;
  }): Promise<ReportRecord> {
    return this.prisma.report.create({
      data: {
        reporterId: input.reporterId,
        targetType: input.targetType,
        targetId: input.targetId,
        reason: input.reason,
      },
      include: { reporter: { select: USER_SUMMARY_SELECT } },
    });
  }

  async findReportById(reportId: string): Promise<ReportRecord | null> {
    return this.prisma.report.findUnique({
      where: { id: reportId },
      include: { reporter: { select: USER_SUMMARY_SELECT } },
    });
  }

  async listReports(options: {
    status?: ReportStatus;
    limit: number;
    cursor?: { createdAt: Date; id: string };
  }): Promise<ReportRecord[]> {
    return this.prisma.report.findMany({
      where: {
        ...(options.status ? { status: options.status } : {}),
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
      include: { reporter: { select: USER_SUMMARY_SELECT } },
    });
  }

  async updateReportStatus(reportId: string, status: ReportStatus): Promise<ReportRecord> {
    return this.prisma.report.update({
      where: { id: reportId },
      data: { status },
      include: { reporter: { select: USER_SUMMARY_SELECT } },
    });
  }

  async recordAuditEvent(input: {
    actorId: string | null;
    action: string;
    targetType: string;
    targetId?: string | null;
    metadata?: Record<string, string | number | boolean | null>;
  }): Promise<AuditEventRecord> {
    const row = await this.prisma.auditEvent.create({
      data: {
        actorId: input.actorId,
        action: input.action,
        targetType: input.targetType,
        targetId: input.targetId ?? null,
        metadata: (input.metadata ?? {}) as Prisma.InputJsonValue,
      },
    });
    return {
      ...row,
      metadata: toMetadata(row.metadata),
    };
  }

  async listAuditEvents(options: {
    actorId?: string;
    action?: string;
    limit: number;
    cursor?: { createdAt: Date; id: string };
  }): Promise<AuditEventRecord[]> {
    const rows = await this.prisma.auditEvent.findMany({
      where: {
        ...(options.actorId ? { actorId: options.actorId } : {}),
        ...(options.action ? { action: options.action } : {}),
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
    });

    return rows.map((row) => ({
      ...row,
      metadata: toMetadata(row.metadata),
    }));
  }

  async deactivateAccount(userId: string): Promise<boolean> {
    const res = await this.prisma.profile.updateMany({
      where: { id: userId, isActive: true },
      data: { isActive: false },
    });
    return res.count > 0;
  }
}
