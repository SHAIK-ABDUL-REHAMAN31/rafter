import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export interface S3HeadResult {
  exists: boolean;
  contentLength?: number;
  contentType?: string;
}

export interface S3StorageClient {
  isConfigured(): boolean;
  createPresignedUploadUrl(params: {
    key: string;
    contentType: string;
    contentLength: number;
  }): Promise<{ uploadUrl: string; expiresInSeconds: number }>;
  createPresignedDownloadUrl(
    key: string,
  ): Promise<{ downloadUrl: string; expiresInSeconds: number }>;
  headObject(key: string): Promise<S3HeadResult>;
  deleteObject(key: string): Promise<void>;
}

export interface AwsS3Config {
  region: string;
  bucketName?: string;
  uploadUrlTtlSeconds: number;
  downloadUrlTtlSeconds: number;
}

/**
 * AWS SDK v3 S3 presigned URL & object management adapter.
 * Uses the ambient IAM role / ECS task role credentials in AWS environments.
 */
export class AwsS3StorageClient implements S3StorageClient {
  private readonly client: S3Client | null;
  private readonly bucketName?: string;
  private readonly uploadTtl: number;
  private readonly downloadTtl: number;

  constructor(config: AwsS3Config) {
    this.bucketName = config.bucketName;
    this.uploadTtl = config.uploadUrlTtlSeconds;
    this.downloadTtl = config.downloadUrlTtlSeconds;
    this.client = config.bucketName ? new S3Client({ region: config.region }) : null;
  }

  isConfigured(): boolean {
    return Boolean(this.client && this.bucketName);
  }

  async createPresignedUploadUrl(params: {
    key: string;
    contentType: string;
    contentLength: number;
  }): Promise<{ uploadUrl: string; expiresInSeconds: number }> {
    if (!this.client || !this.bucketName) {
      throw new Error("S3 bucket is not configured");
    }

    const command = new PutObjectCommand({
      Bucket: this.bucketName,
      Key: params.key,
      ContentType: params.contentType,
      ContentLength: params.contentLength,
    });

    const uploadUrl = await getSignedUrl(this.client, command, {
      expiresIn: this.uploadTtl,
    });

    return {
      uploadUrl,
      expiresInSeconds: this.uploadTtl,
    };
  }

  async createPresignedDownloadUrl(
    key: string,
  ): Promise<{ downloadUrl: string; expiresInSeconds: number }> {
    if (!this.client || !this.bucketName) {
      throw new Error("S3 bucket is not configured");
    }

    const command = new GetObjectCommand({
      Bucket: this.bucketName,
      Key: key,
    });

    const downloadUrl = await getSignedUrl(this.client, command, {
      expiresIn: this.downloadTtl,
    });

    return {
      downloadUrl,
      expiresInSeconds: this.downloadTtl,
    };
  }

  async headObject(key: string): Promise<S3HeadResult> {
    if (!this.client || !this.bucketName) {
      return { exists: false };
    }
    try {
      const res = await this.client.send(
        new HeadObjectCommand({
          Bucket: this.bucketName,
          Key: key,
        }),
      );
      return {
        exists: true,
        contentLength: res.ContentLength,
        contentType: res.ContentType,
      };
    } catch {
      return { exists: false };
    }
  }

  async deleteObject(key: string): Promise<void> {
    if (!this.client || !this.bucketName) {
      return;
    }
    await this.client.send(
      new DeleteObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      }),
    );
  }
}
