import { ApplicationStatus, JobStatus } from "@prisma/client";
import {
  requireAuthenticatedUser,
  requireJobOwner,
  requireNotBlocked,
} from "../../core/policies/authorization";
import type { S3StorageClient } from "../../integrations/s3/s3.client";
import type { AuthenticatedUser } from "../../types/express";
import { Errors } from "../../utils/errors";
import {
  buildPaginatedResult,
  decodeCursor,
  type PaginatedResult,
} from "../../utils/pagination";
import type { CompanyRepository } from "../companies/companies.types";
import type { JobRepository } from "../jobs/jobs.types";
import type { NotificationService } from "../notifications/notifications.service";
import type { ProfileRepository } from "../profiles/profiles.types";
import type {
  ApplicationRepository,
  CreateApplicationInput,
  JobApplicationDto,
  JobApplicationRecord,
} from "./applications.types";

function toDto(row: JobApplicationRecord): JobApplicationDto {
  return {
    id: row.id,
    jobId: row.jobId,
    applicantId: row.applicantId,
    applicant: row.applicant,
    job: row.job,
    resumeKey: row.resumeKey,
    coverLetter: row.coverLetter,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export class ApplicationService {
  constructor(
    private readonly applicationRepo: ApplicationRepository,
    private readonly jobRepo: JobRepository,
    private readonly companyRepo: CompanyRepository,
    private readonly profileRepo: ProfileRepository,
    private readonly notificationService?: NotificationService,
    private readonly s3Client?: S3StorageClient,
  ) {}

  async applyToJob(
    jobId: string,
    authUser: AuthenticatedUser | undefined,
    input: CreateApplicationInput,
  ): Promise<JobApplicationDto> {
    const user = requireAuthenticatedUser(authUser);
    await this.profileRepo.ensureProfile(user.id, user.email);

    const job = await this.jobRepo.findById(jobId);
    if (!job) {
      throw Errors.notFound("Job not found");
    }
    if (job.status !== JobStatus.PUBLISHED) {
      throw Errors.conflict("Applications are only accepted for published jobs");
    }

    await requireNotBlocked(this.profileRepo, user.id, job.createdBy);

    if (input.resumeKey && !input.resumeKey.startsWith(`uploads/resume/${user.id}/`)) {
      throw Errors.forbidden("Resume key does not belong to the applicant");
    }

    const created = await this.applicationRepo.createApplication(jobId, user.id, input);

    if (this.notificationService) {
      await this.notificationService.notify({
        recipientId: job.createdBy,
        actorId: user.id,
        type: "JOB_APPLICATION_RECEIVED",
        entityType: "job_application",
        entityId: created.id,
        dedupeKey: `job_app:${created.id}`,
        payload: { jobId: job.id, jobTitle: job.title },
      });
    }

    return toDto(created);
  }

  async listMyApplications(
    authUser: AuthenticatedUser | undefined,
    pagination: { limit: number; cursor?: string },
  ): Promise<PaginatedResult<JobApplicationDto>> {
    const user = requireAuthenticatedUser(authUser);
    const cursor = pagination.cursor ? decodeCursor(pagination.cursor) : undefined;
    const rows = await this.applicationRepo.listByApplicant({
      applicantId: user.id,
      limit: pagination.limit,
      cursor,
    });

    const pageResult = buildPaginatedResult(rows, pagination.limit);
    return {
      data: pageResult.data.map(toDto),
      page: pageResult.page,
    };
  }

  async listJobApplications(
    jobId: string,
    authUser: AuthenticatedUser | undefined,
    pagination: { limit: number; cursor?: string },
  ): Promise<PaginatedResult<JobApplicationDto>> {
    const user = requireAuthenticatedUser(authUser);
    await requireJobOwner(this.jobRepo, this.companyRepo, jobId, user);

    const cursor = pagination.cursor ? decodeCursor(pagination.cursor) : undefined;
    const rows = await this.applicationRepo.listByJob({
      jobId,
      limit: pagination.limit,
      cursor,
    });

    const pageResult = buildPaginatedResult(rows, pagination.limit);
    return {
      data: pageResult.data.map(toDto),
      page: pageResult.page,
    };
  }

  async updateApplicationStatus(
    applicationId: string,
    authUser: AuthenticatedUser | undefined,
    nextStatus: ApplicationStatus,
  ): Promise<JobApplicationDto> {
    const user = requireAuthenticatedUser(authUser);
    const existing = await this.applicationRepo.findById(applicationId);
    if (!existing) {
      throw Errors.notFound("Application not found");
    }

    const isApplicant = existing.applicantId === user.id;
    if (isApplicant && nextStatus === ApplicationStatus.WITHDRAWN) {
      const updated = await this.applicationRepo.updateStatus(applicationId, nextStatus);
      return toDto(updated);
    }

    await requireJobOwner(this.jobRepo, this.companyRepo, existing.jobId, user);

    if (existing.status === ApplicationStatus.WITHDRAWN) {
      throw Errors.conflict("Withdrawn applications cannot change status");
    }

    const updated = await this.applicationRepo.updateStatus(applicationId, nextStatus);

    if (this.notificationService) {
      await this.notificationService.notify({
        recipientId: existing.applicantId,
        actorId: user.id,
        type: "APPLICATION_STATUS_CHANGED",
        entityType: "job_application",
        entityId: applicationId,
        dedupeKey: `app_status:${applicationId}:${nextStatus}:${updated.updatedAt.toISOString()}`,
        payload: {
          jobId: existing.jobId,
          status: nextStatus,
        },
      });
    }

    return toDto(updated);
  }

  async getResumeDownloadUrl(
    applicationId: string,
    authUser: AuthenticatedUser | undefined,
  ): Promise<{ downloadUrl: string; expiresInSeconds: number }> {
    const user = requireAuthenticatedUser(authUser);
    const existing = await this.applicationRepo.findById(applicationId);
    if (!existing) {
      throw Errors.notFound("Application not found");
    }

    if (existing.applicantId !== user.id) {
      await requireJobOwner(this.jobRepo, this.companyRepo, existing.jobId, user);
    }

    if (!existing.resumeKey) {
      throw Errors.notFound("No resume attached to this application");
    }
    if (!this.s3Client || !this.s3Client.isConfigured()) {
      throw Errors.serviceUnavailable("S3 storage is not configured");
    }

    return this.s3Client.createPresignedDownloadUrl(existing.resumeKey);
  }
}
