import { UploadStatus, type PrismaClient, type Upload } from "@prisma/client";
import type { CreateUploadInput, UploadRecord, UploadRepository } from "./uploads.types";

function toRecord(row: Upload): UploadRecord {
  return {
    id: row.id,
    ownerId: row.ownerId,
    purpose: row.purpose,
    s3Key: row.s3Key,
    mimeType: row.mimeType,
    sizeBytes: Number(row.sizeBytes),
    status: row.status,
    createdAt: row.createdAt,
    completedAt: row.completedAt,
    deletedAt: row.deletedAt,
  };
}

export class PrismaUploadRepository implements UploadRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async createPending(input: CreateUploadInput): Promise<UploadRecord> {
    const row = await this.prisma.upload.create({
      data: {
        ownerId: input.ownerId,
        purpose: input.purpose,
        s3Key: input.s3Key,
        mimeType: input.mimeType,
        sizeBytes: BigInt(input.sizeBytes),
        status: UploadStatus.PENDING,
      },
    });
    return toRecord(row);
  }

  async findById(uploadId: string): Promise<UploadRecord | null> {
    const row = await this.prisma.upload.findFirst({
      where: { id: uploadId, deletedAt: null },
    });
    return row ? toRecord(row) : null;
  }

  async listAbandonedPending(olderThan: Date, limit: number): Promise<UploadRecord[]> {
    const rows = await this.prisma.upload.findMany({
      where: {
        status: UploadStatus.PENDING,
        deletedAt: null,
        createdAt: { lt: olderThan },
      },
      orderBy: [{ createdAt: "asc" }],
      take: limit,
    });
    return rows.map(toRecord);
  }

  async markCompleted(uploadId: string): Promise<UploadRecord> {
    const row = await this.prisma.upload.update({
      where: { id: uploadId },
      data: {
        status: UploadStatus.COMPLETED,
        completedAt: new Date(),
      },
    });
    return toRecord(row);
  }

  async markDeleted(uploadId: string): Promise<void> {
    await this.prisma.upload.update({
      where: { id: uploadId },
      data: {
        status: UploadStatus.DELETED,
        deletedAt: new Date(),
      },
    });
  }
}
