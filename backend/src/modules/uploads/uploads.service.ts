import { randomUUID } from "node:crypto";
import { UploadStatus, type UploadPurpose } from "@prisma/client";
import {
  requireAuthenticatedUser,
  requireResourceOwner,
} from "../../core/policies/authorization";
import type { S3StorageClient } from "../../integrations/s3/s3.client";
import type { AuthenticatedUser } from "../../types/express";
import { Errors } from "../../utils/errors";
import type { ProfileRepository } from "../profiles/profiles.types";
import { extractSafeExtension, PURPOSE_RULES } from "./uploads.schemas";
import type { UploadDto, UploadRecord, UploadRepository } from "./uploads.types";

function toDto(record: UploadRecord): UploadDto {
  return {
    id: record.id,
    ownerId: record.ownerId,
    purpose: record.purpose,
    s3Key: record.s3Key,
    mimeType: record.mimeType,
    sizeBytes: record.sizeBytes,
    status: record.status,
    createdAt: record.createdAt.toISOString(),
    completedAt: record.completedAt ? record.completedAt.toISOString() : null,
  };
}

export class UploadService {
  constructor(
    private readonly uploadRepo: UploadRepository,
    private readonly profileRepo: ProfileRepository,
    private readonly s3Client: S3StorageClient,
  ) {}

  async presignUpload(
    authUser: AuthenticatedUser | undefined,
    input: {
      purpose: UploadPurpose;
      fileName: string;
      mimeType: string;
      sizeBytes: number;
    },
  ): Promise<{
    uploadId: string;
    s3Key: string;
    uploadUrl: string;
    expiresInSeconds: number;
    requiredHeaders: Record<string, string>;
  }> {
    const user = requireAuthenticatedUser(authUser);
    if (!this.s3Client.isConfigured()) {
      throw Errors.serviceUnavailable("S3 storage is not configured");
    }

    await this.profileRepo.ensureProfile(user.id, user.email);

    const ext = extractSafeExtension(input.fileName);
    if (!ext) {
      throw Errors.validation("Invalid file extension");
    }

    // Generate server-controlled random S3 object key scoped to purpose & owner.
    const purposeSegment = input.purpose.toLowerCase();
    const s3Key = `uploads/${purposeSegment}/${user.id}/${randomUUID()}.${ext}`;

    const pending = await this.uploadRepo.createPending({
      ownerId: user.id,
      purpose: input.purpose,
      s3Key,
      mimeType: input.mimeType,
      sizeBytes: input.sizeBytes,
    });

    const signed = await this.s3Client.createPresignedUploadUrl({
      key: s3Key,
      contentType: input.mimeType,
      contentLength: input.sizeBytes,
    });

    return {
      uploadId: pending.id,
      s3Key,
      uploadUrl: signed.uploadUrl,
      expiresInSeconds: signed.expiresInSeconds,
      requiredHeaders: {
        "Content-Type": input.mimeType,
      },
    };
  }

  async completeUpload(
    authUser: AuthenticatedUser | undefined,
    uploadId: string,
  ): Promise<UploadDto> {
    const user = requireAuthenticatedUser(authUser);
    if (!this.s3Client.isConfigured()) {
      throw Errors.serviceUnavailable("S3 storage is not configured");
    }

    const record = await this.uploadRepo.findById(uploadId);
    if (!record || record.status === UploadStatus.DELETED) {
      throw Errors.notFound("Upload record not found");
    }

    requireResourceOwner(user, record.ownerId);

    if (record.status === UploadStatus.COMPLETED) {
      return toDto(record);
    }

    const head = await this.s3Client.headObject(record.s3Key);
    if (!head.exists) {
      throw Errors.badRequest("Uploaded object not found in S3; upload before completing");
    }

    const maxBytes = PURPOSE_RULES[record.purpose].maxBytes;
    if (head.contentLength !== undefined && (head.contentLength <= 0 || head.contentLength > maxBytes)) {
      await this.s3Client.deleteObject(record.s3Key);
      throw Errors.badRequest("Uploaded file size violates upload policy");
    }

    if (head.contentType && head.contentType.toLowerCase() !== record.mimeType) {
      await this.s3Client.deleteObject(record.s3Key);
      throw Errors.badRequest("Uploaded file content-type does not match presigned type");
    }

    const completed = await this.uploadRepo.markCompleted(record.id);
    return toDto(completed);
  }

  async getDownloadUrl(
    uploadId: string,
    authUser: AuthenticatedUser | undefined,
  ): Promise<{ downloadUrl: string; expiresInSeconds: number }> {
    const user = requireAuthenticatedUser(authUser);
    if (!this.s3Client.isConfigured()) {
      throw Errors.serviceUnavailable("S3 storage is not configured");
    }

    const record = await this.uploadRepo.findById(uploadId);
    if (!record || record.status !== UploadStatus.COMPLETED) {
      throw Errors.notFound("Completed upload not found");
    }

    requireResourceOwner(user, record.ownerId);
    return this.s3Client.createPresignedDownloadUrl(record.s3Key);
  }

  async deleteUpload(
    uploadId: string,
    authUser: AuthenticatedUser | undefined,
  ): Promise<void> {
    const user = requireAuthenticatedUser(authUser);
    const record = await this.uploadRepo.findById(uploadId);
    if (!record || record.status === UploadStatus.DELETED) {
      throw Errors.notFound("Upload record not found");
    }

    requireResourceOwner(user, record.ownerId, true);

    if (this.s3Client.isConfigured()) {
      await this.s3Client.deleteObject(record.s3Key);
    }

    await this.uploadRepo.markDeleted(record.id);
  }

  /**
   * Cleans up abandoned PENDING uploads older than the given threshold.
   * Safe to invoke from a scheduled job (EventBridge/cron) or CLI script.
   */
  async cleanupAbandonedUploads(
    olderThanMinutes = 60,
    limit = 100,
  ): Promise<{ scanned: number; deleted: number; failed: number }> {
    const cutoff = new Date(Date.now() - olderThanMinutes * 60 * 1000);
    const stale = await this.uploadRepo.listAbandonedPending(cutoff, limit);
    let deleted = 0;
    let failed = 0;

    for (const record of stale) {
      try {
        if (this.s3Client.isConfigured()) {
          await this.s3Client.deleteObject(record.s3Key);
        }
        await this.uploadRepo.markDeleted(record.id);
        deleted += 1;
      } catch {
        failed += 1;
      }
    }

    return { scanned: stale.length, deleted, failed };
  }
}
