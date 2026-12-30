import type { S3StorageClient } from "./s3.client";

interface CacheEntry {
  url: string;
  expiresAtMs: number;
}

const CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_CACHE_ENTRIES = 1000;

/**
 * Resolves private S3 object keys into short-lived presigned GET URLs for DTO serialization.
 * Uses a bounded in-memory cache to avoid redundant signing calls inside hot feed loops.
 * Returns null cleanly when S3 is unconfigured or signing fails.
 */
export class SignedUrlResolver {
  private readonly cache = new Map<string, CacheEntry>();

  constructor(private readonly s3Client?: S3StorageClient) {}

  async resolve(key: string | null | undefined): Promise<string | null> {
    if (!key || !this.s3Client || !this.s3Client.isConfigured()) {
      return null;
    }

    const now = Date.now();
    const cached = this.cache.get(key);
    if (cached && cached.expiresAtMs > now) {
      return cached.url;
    }

    try {
      const { downloadUrl, expiresInSeconds } =
        await this.s3Client.createPresignedDownloadUrl(key);
      const ttlMs = Math.min(CACHE_TTL_MS, Math.max(30, expiresInSeconds - 30) * 1000);
      if (this.cache.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = this.cache.keys().next().value;
        if (oldestKey) {
          this.cache.delete(oldestKey);
        }
      }
      this.cache.set(key, { url: downloadUrl, expiresAtMs: now + ttlMs });
      return downloadUrl;
    } catch {
      return null;
    }
  }
}
