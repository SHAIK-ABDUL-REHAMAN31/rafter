import type { ReportStatus } from "@prisma/client";

export interface BlockUserSummary {
  id: string;
  username: string;
  displayName: string;
  avatarKey: string | null;
}

export interface BlockRecord {
  blockerId: string;
  blockedId: string;
  createdAt: Date;
  blocked: BlockUserSummary;
}

export interface BlockDto {
  blockedId: string;
  blocked: BlockUserSummary;
  createdAt: string;
}

export interface ReportRecord {
  id: string;
  reporterId: string;
  targetType: string;
  targetId: string;
  reason: string;
  status: ReportStatus;
  createdAt: Date;
  reporter: BlockUserSummary;
}

export interface ReportDto {
  id: string;
  reporterId: string;
  reporter: BlockUserSummary;
  targetType: string;
  targetId: string;
  reason: string;
  status: ReportStatus;
  createdAt: string;
}

export interface AuditEventRecord {
  id: string;
  actorId: string | null;
  action: string;
  targetType: string;
  targetId: string | null;
  metadata: Record<string, string | number | boolean | null>;
  createdAt: Date;
}

export interface AuditEventDto {
  id: string;
  actorId: string | null;
  action: string;
  targetType: string;
  targetId: string | null;
  metadata: Record<string, string | number | boolean | null>;
  createdAt: string;
}

export interface ModerationRepository {
  blockUser(blockerId: string, blockedId: string): Promise<BlockRecord>;
  unblockUser(blockerId: string, blockedId: string): Promise<boolean>;
  listBlocks(blockerId: string): Promise<BlockRecord[]>;
  createReport(input: {
    reporterId: string;
    targetType: string;
    targetId: string;
    reason: string;
  }): Promise<ReportRecord>;
  findReportById(reportId: string): Promise<ReportRecord | null>;
  listReports(options: {
    status?: ReportStatus;
    limit: number;
    cursor?: { createdAt: Date; id: string };
  }): Promise<ReportRecord[]>;
  updateReportStatus(reportId: string, status: ReportStatus): Promise<ReportRecord>;
  recordAuditEvent(input: {
    actorId: string | null;
    action: string;
    targetType: string;
    targetId?: string | null;
    metadata?: Record<string, string | number | boolean | null>;
  }): Promise<AuditEventRecord>;
  listAuditEvents(options: {
    actorId?: string;
    action?: string;
    limit: number;
    cursor?: { createdAt: Date; id: string };
  }): Promise<AuditEventRecord[]>;
  deactivateAccount(userId: string): Promise<boolean>;
}
