import { UploadPurpose, UploadStatus } from "@prisma/client";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../../src/app";
import { parseEnv } from "../../src/config/env";
import { createLogger } from "../../src/config/logger";
import { SupabaseJwtVerifier } from "../../src/integrations/supabase/jwt-verifier";
import { UploadService } from "../../src/modules/uploads/uploads.service";
import {
  createInMemoryRepositories,
  InMemoryDatabase,
  InMemoryS3StorageClient,
  signTestJwt,
  TEST_JWT_SECRET,
  TEST_SUPABASE_URL,
} from "../helpers/in-memory-store";

function createHardeningApp(options?: { maxStrict?: number; maxWrite?: number }) {
  const db = new InMemoryDatabase();
  const repositories = createInMemoryRepositories(db);
  const s3Client = new InMemoryS3StorageClient();
  const config = parseEnv({
    NODE_ENV: "production",
    FRONTEND_ORIGIN: "http://localhost:3000",
    SUPABASE_URL: TEST_SUPABASE_URL,
    SUPABASE_JWT_SECRET: TEST_JWT_SECRET,
    DATABASE_URL: "postgresql://postgres:postgres@localhost:5432/rafter_test",
    RATE_LIMIT_MAX_STRICT: String(options?.maxStrict ?? 10),
    RATE_LIMIT_MAX_WRITE: String(options?.maxWrite ?? 30),
  });
  const jwtVerifier = new SupabaseJwtVerifier({
    supabaseUrl: config.supabaseUrl,
    jwksUrl: config.supabaseJwksUrl,
    jwtSecret: config.supabaseJwtSecret,
  });

  const app = createApp({
    config,
    logger: createLogger("silent"),
    jwtVerifier,
    s3Client,
    checkReadiness: async () => true,
    repositories,
  });

  return { app, db, repositories, s3Client };
}

describe("Phases 10–12 Hardening: S3 Ownership, Cleanup, Injection & Rate Limits", () => {
  const aliceId = "11111111-1111-4111-8111-111111111111";
  const bobId = "22222222-2222-4222-8222-222222222222";

  it("blocks attaching another user's S3 keys to profiles, posts, and companies", async () => {
    const { app, db } = createHardeningApp();
    db.seedProfile({ id: aliceId, username: "alice" });
    db.seedProfile({ id: bobId, username: "bob" });
    const aliceToken = await signTestJwt({ sub: aliceId });

    // Profile avatar & cover ownership
    const badAvatar = await request(app)
      .patch("/api/v1/me")
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ avatarKey: `uploads/avatar/${bobId}/stolen.png` });
    expect(badAvatar.status).toBe(403);

    const badCover = await request(app)
      .patch("/api/v1/me")
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ coverKey: `uploads/cover/${bobId}/stolen.png` });
    expect(badCover.status).toBe(403);

    // Post media ownership
    const badPostMedia = await request(app)
      .post("/api/v1/posts")
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({
        body: "Trying to steal Bob media",
        media: [
          {
            s3Key: `uploads/post_media/${bobId}/stolen.png`,
            mediaType: "image/png",
            sizeBytes: 1024,
          },
        ],
      });
    expect(badPostMedia.status).toBe(403);

    // Company logo ownership
    const badLogo = await request(app)
      .post("/api/v1/companies")
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({
        name: "Alice Corp",
        slug: "alice-corp",
        logoKey: `uploads/company_logo/${bobId}/stolen.png`,
      });
    expect(badLogo.status).toBe(403);

    // Valid own keys succeed
    const okAvatar = await request(app)
      .patch("/api/v1/me")
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ avatarKey: `uploads/avatar/${aliceId}/mine.png` });
    expect(okAvatar.status).toBe(200);
  });

  it("handles SQL-injection-like inputs and malformed cursors safely", async () => {
    const { app, db } = createHardeningApp();
    db.seedProfile({ id: aliceId, username: "alice" });
    const aliceToken = await signTestJwt({ sub: aliceId });

    // Unsafe username rejected by Zod schema
    const sqliUser = await request(app).get(
      "/api/v1/profiles/check-username?username=" + encodeURIComponent("admin' OR 1=1;--"),
    );
    expect(sqliUser.status).toBe(400);

    // Job search treats SQL-injection string as harmless literal query
    const sqliJobs = await request(app).get(
      "/api/v1/jobs?q=" + encodeURIComponent("'; DROP TABLE jobs; --"),
    );
    expect(sqliJobs.status).toBe(200);
    expect(sqliJobs.body.data).toEqual([]);

    // Malformed cursor returns controlled 400
    const badCursor = await request(app)
      .get("/api/v1/feed?cursor=not-a-valid-cursor")
      .set("Authorization", `Bearer ${aliceToken}`);
    expect(badCursor.status).toBe(400);
  });

  it("cleans up abandoned PENDING uploads older than threshold without touching completed/recent ones", async () => {
    const { db, repositories, s3Client } = createHardeningApp();
    db.seedProfile({ id: aliceId, username: "alice" });

    const service = new UploadService(repositories.uploads, repositories.profiles, s3Client);

    const stalePending = await repositories.uploads.createPending({
      ownerId: aliceId,
      purpose: UploadPurpose.POST_MEDIA,
      s3Key: `uploads/post_media/${aliceId}/stale.png`,
      mimeType: "image/png",
      sizeBytes: 2048,
    });
    const recentPending = await repositories.uploads.createPending({
      ownerId: aliceId,
      purpose: UploadPurpose.POST_MEDIA,
      s3Key: `uploads/post_media/${aliceId}/recent.png`,
      mimeType: "image/png",
      sizeBytes: 2048,
    });
    const completed = await repositories.uploads.createPending({
      ownerId: aliceId,
      purpose: UploadPurpose.AVATAR,
      s3Key: `uploads/avatar/${aliceId}/done.png`,
      mimeType: "image/png",
      sizeBytes: 1024,
    });
    await repositories.uploads.markCompleted(completed.id);

    // Explicitly stamp timestamps relative to real wall clock (InMemoryDatabase uses a fixed epoch).
    const storedStale = db.uploads.get(stalePending.id)!;
    db.uploads.set(stalePending.id, {
      ...storedStale,
      createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
    });
    const storedRecent = db.uploads.get(recentPending.id)!;
    db.uploads.set(recentPending.id, {
      ...storedRecent,
      createdAt: new Date(),
    });

    s3Client.objects.set(stalePending.s3Key, { contentLength: 2048, contentType: "image/png" });
    s3Client.objects.set(recentPending.s3Key, { contentLength: 2048, contentType: "image/png" });
    s3Client.objects.set(completed.s3Key, { contentLength: 1024, contentType: "image/png" });

    const result = await service.cleanupAbandonedUploads(60, 100);
    expect(result).toEqual({ scanned: 1, deleted: 1, failed: 0 });
    expect(db.uploads.get(stalePending.id)?.status).toBe(UploadStatus.DELETED);
    expect(s3Client.objects.has(stalePending.s3Key)).toBe(false);
    expect(db.uploads.get(recentPending.id)?.status).toBe(UploadStatus.PENDING);
    expect(db.uploads.get(completed.id)?.status).toBe(UploadStatus.COMPLETED);
  });

  it("enforces per-conversation messaging rate limit returning 429", async () => {
    const { app, db } = createHardeningApp({ maxStrict: 10, maxWrite: 2 });
    db.seedProfile({ id: aliceId, username: "alice" });
    db.seedProfile({ id: bobId, username: "bob" });
    const aliceToken = await signTestJwt({ sub: aliceId });

    const convoRes = await request(app)
      .post("/api/v1/conversations")
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ participantIds: [bobId] });
    expect(convoRes.status).toBe(201);
    const convoId = (convoRes.body.data as { id: string }).id;

    expect(
      (
        await request(app)
          .post(`/api/v1/conversations/${convoId}/messages`)
          .set("Authorization", `Bearer ${aliceToken}`)
          .send({ body: "First message" })
      ).status,
    ).toBe(201);

    expect(
      (
        await request(app)
          .post(`/api/v1/conversations/${convoId}/messages`)
          .set("Authorization", `Bearer ${aliceToken}`)
          .send({ body: "Second message" })
      ).status,
    ).toBe(201);

    const limited = await request(app)
      .post(`/api/v1/conversations/${convoId}/messages`)
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ body: "Third message should hit limiter" });
    expect(limited.status).toBe(429);
    expect(limited.body.error.code).toBe("RATE_LIMITED");
  });
});
