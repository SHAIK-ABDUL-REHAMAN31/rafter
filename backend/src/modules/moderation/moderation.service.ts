import type { ReportStatus } from "@prisma/client";
import {
  requireAuthenticatedUser,
  requireRole,
} from "../../core/policies/authorization";
import type { AuthenticatedUser } from "../../types/express";
import { Errors } from "../../utils/errors";
import {
  buildPaginatedResult,
  decodeCursor,
  type PaginatedResult,
} from "../../utils/pagination";
import type { ProfileRepository } from "../profiles/profiles.types";
import type {
  AuditEventDto,
  AuditEventRecord,
  BlockDto,
  BlockRecord,
  ModerationRepository,
  ReportDto,
  ReportRecord,
} from "./moderation.types";

function toBlockDto(row: BlockRecord): BlockDto {
  return {
    blockedId: row.blockedId,
    blocked: row.blocked,
    createdAt: row.createdAt.toISOString(),
  };
}

function toReportDto(row: ReportRecord): ReportDto {
  return {
    id: row.id,
    reporterId: row.reporterId,
    reporter: row.reporter,
    targetType: row.targetType,
    targetId: row.targetId,
    reason: row.reason,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
  };
}

function toAuditDto(row: AuditEventRecord): AuditEventDto {
  return {
    id: row.id,
    actorId: row.actorId,
    action: row.action,
    targetType: row.targetType,
    targetId: row.targetId,
    metadata: row.metadata,
    createdAt: row.createdAt.toISOString(),
  };
}

export class ModerationService {
  constructor(
    private readonly moderationRepo: ModerationRepository,
    private readonly profileRepo: ProfileRepository,
  ) {}

  async blockUser(
    authUser: AuthenticatedUser | undefined,
    targetUserId: string,
  ): Promise<BlockDto> {
    const user = requireAuthenticatedUser(authUser);
    if (user.id === targetUserId) {
      throw Errors.badRequest("You cannot block yourself");
    }

    await this.profileRepo.ensureProfile(user.id, user.email);
    const target = await this.profileRepo.findById(targetUserId);
    if (!target || !target.isActive) {
      throw Errors.notFound("Target user not found");
    }

    const block = await this.moderationRepo.blockUser(user.id, targetUserId);
    await this.moderationRepo.recordAuditEvent({
      actorId: user.id,
      action: "USER_BLOCKED",
      targetType: "profile",
      targetId: targetUserId,
    });
    return toBlockDto(block);
  }

  async unblockUser(
    authUser: AuthenticatedUser | undefined,
    targetUserId: string,
  ): Promise<void> {
    const user = requireAuthenticatedUser(authUser);
    const removed = await this.moderationRepo.unblockUser(user.id, targetUserId);
    if (!removed) {
      throw Errors.notFound("Block record not found");
    }
    await this.moderationRepo.recordAuditEvent({
      actorId: user.id,
      action: "USER_UNBLOCKED",
      targetType: "profile",
      targetId: targetUserId,
    });
  }

  async listBlocks(authUser: AuthenticatedUser | undefined): Promise<BlockDto[]> {
    const user = requireAuthenticatedUser(authUser);
    const rows = await this.moderationRepo.listBlocks(user.id);
    return rows.map(toBlockDto);
  }

  async createReport(
    authUser: AuthenticatedUser | undefined,
    input: { targetType: string; targetId: string; reason: string },
  ): Promise<ReportDto> {
    const user = requireAuthenticatedUser(authUser);
    await this.profileRepo.ensureProfile(user.id, user.email);

    const created = await this.moderationRepo.createReport({
      reporterId: user.id,
      targetType: input.targetType,
      targetId: input.targetId,
      reason: input.reason,
    });

    await this.moderationRepo.recordAuditEvent({
      actorId: user.id,
      action: "REPORT_SUBMITTED",
      targetType: input.targetType,
      targetId: input.targetId,
      metadata: { reportId: created.id },
    });

    return toReportDto(created);
  }

  async listReports(
    authUser: AuthenticatedUser | undefined,
    query: { status?: ReportStatus; limit: number; cursor?: string },
  ): Promise<PaginatedResult<ReportDto>> {
    requireRole(authUser, ["MODERATOR", "ADMIN"]);
    const cursor = query.cursor ? decodeCursor(query.cursor) : undefined;
    const rows = await this.moderationRepo.listReports({
      status: query.status,
      limit: query.limit,
      cursor,
    });
    const pageResult = buildPaginatedResult(rows, query.limit);
    return {
      data: pageResult.data.map(toReportDto),
      page: pageResult.page,
    };
  }

  async updateReportStatus(
    reportId: string,
    authUser: AuthenticatedUser | undefined,
    status: ReportStatus,
  ): Promise<ReportDto> {
    requireRole(authUser, ["MODERATOR", "ADMIN"]);
    const user = requireAuthenticatedUser(authUser);
    const existing = await this.moderationRepo.findReportById(reportId);
    if (!existing) {
      throw Errors.notFound("Report not found");
    }

    const updated = await this.moderationRepo.updateReportStatus(reportId, status);
    await this.moderationRepo.recordAuditEvent({
      actorId: user.id,
      action: "REPORT_STATUS_UPDATED",
      targetType: "report",
      targetId: reportId,
      metadata: { previousStatus: existing.status, nextStatus: status },
    });
    return toReportDto(updated);
  }

  async listAuditEvents(
    authUser: AuthenticatedUser | undefined,
    query: { actorId?: string; action?: string; limit: number; cursor?: string },
  ): Promise<PaginatedResult<AuditEventDto>> {
    requireRole(authUser, ["ADMIN"]);
    const cursor = query.cursor ? decodeCursor(query.cursor) : undefined;
    const rows = await this.moderationRepo.listAuditEvents({
      actorId: query.actorId,
      action: query.action,
      limit: query.limit,
      cursor,
    });
    const pageResult = buildPaginatedResult(rows, query.limit);
    return {
      data: pageResult.data.map(toAuditDto),
      page: pageResult.page,
    };
  }

  async deactivateMyAccount(
    authUser: AuthenticatedUser | undefined,
  ): Promise<{ deactivated: boolean }> {
    const user = requireAuthenticatedUser(authUser);
    await this.profileRepo.ensureProfile(user.id, user.email);
    const deactivated = await this.moderationRepo.deactivateAccount(user.id);
    if (!deactivated) {
      throw Errors.conflict("Account is already deactivated");
    }
    await this.moderationRepo.recordAuditEvent({
      actorId: user.id,
      action: "ACCOUNT_DEACTIVATED",
      targetType: "profile",
      targetId: user.id,
    });
    return { deactivated: true };
  }
}
