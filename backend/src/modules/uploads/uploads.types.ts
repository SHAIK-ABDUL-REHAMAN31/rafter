import type { UploadPurpose, UploadStatus } from "@prisma/client";

export interface UploadRecord {
  id: string;
  ownerId: string;
  purpose: UploadPurpose;
  s3Key: string;
  mimeType: string;
  sizeBytes: number;
  status: UploadStatus;
  createdAt: Date;
  completedAt: Date | null;
  deletedAt: Date | null;
}

export interface UploadDto {
  id: string;
  ownerId: string;
  purpose: UploadPurpose;
  s3Key: string;
  mimeType: string;
  sizeBytes: number;
  status: UploadStatus;
  createdAt: string;
  completedAt: string | null;
}

export interface CreateUploadInput {
  ownerId: string;
  purpose: UploadPurpose;
  s3Key: string;
  mimeType: string;
  sizeBytes: number;
}

export interface UploadRepository {
  createPending(input: CreateUploadInput): Promise<UploadRecord>;
  findById(uploadId: string): Promise<UploadRecord | null>;
  listAbandonedPending(olderThan: Date, limit: number): Promise<UploadRecord[]>;
  markCompleted(uploadId: string): Promise<UploadRecord>;
  markDeleted(uploadId: string): Promise<void>;
}
