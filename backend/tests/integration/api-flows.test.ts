import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../../src/app";
import { parseEnv } from "../../src/config/env";
import { createLogger } from "../../src/config/logger";
import { SupabaseJwtVerifier } from "../../src/integrations/supabase/jwt-verifier";
import {
  createInMemoryRepositories,
  InMemoryDatabase,
  InMemoryS3StorageClient,
  signTestJwt,
  TEST_JWT_SECRET,
  TEST_SUPABASE_URL,
} from "../helpers/in-memory-store";

function setupTestServer(options?: { dbHealthy?: boolean }) {
  const db = new InMemoryDatabase();
  const repositories = createInMemoryRepositories(db);
  const config = parseEnv({
    NODE_ENV: "test",
    FRONTEND_ORIGIN: "http://localhost:3000",
    SUPABASE_URL: TEST_SUPABASE_URL,
    SUPABASE_JWT_SECRET: TEST_JWT_SECRET,
    DATABASE_URL: "postgresql://postgres:postgres@localhost:5432/rafter_test",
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
    s3Client: new InMemoryS3StorageClient(),
    checkReadiness: async () => options?.dbHealthy ?? true,
    repositories,
  });

  return { app, db };
}

describe("Phases 1–5 Integration Flows", () => {
  const aliceId = "11111111-1111-4111-8111-111111111111";
  const bobId = "22222222-2222-4222-8222-222222222222";

  it("serves /health, /ready, /api/v1, and 404 with requestId", async () => {
    const healthy = setupTestServer({ dbHealthy: true });
    const h = await request(healthy.app).get("/health");
    expect(h.status).toBe(200);
    expect(h.body.status).toBe("ok");
    expect(h.headers["x-request-id"]).toBeTruthy();

    const r = await request(healthy.app).get("/ready");
    expect(r.status).toBe(200);

    const v1 = await request(healthy.app).get("/api/v1");
    expect(v1.status).toBe(200);
    expect(v1.body.version).toBe("v1");

    const missing = await request(healthy.app).get("/api/v1/does-not-exist");
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe("NOT_FOUND");

    const unhealthy = setupTestServer({ dbHealthy: false });
    const rDown = await request(unhealthy.app).get("/ready");
    expect(rDown.status).toBe(503);
  });

  it("handles profile auto-provisioning, updates, settings, and username checks", async () => {
    const { app, db } = setupTestServer();
    db.seedProfile({ id: bobId, username: "bob_builder", displayName: "Bob" });

    const aliceToken = await signTestJwt({ sub: aliceId, email: "alice@rafter.dev" });

    // Auto-creates profile on first GET /me
    const me = await request(app)
      .get("/api/v1/me")
      .set("Authorization", `Bearer ${aliceToken}`);
    expect(me.status).toBe(200);
    expect(me.body.data.id).toBe(aliceId);

    // Check username availability
    const avail = await request(app).get("/api/v1/profiles/check-username?username=Alice_Dev");
    expect(avail.status).toBe(200);
    expect(avail.body.data).toEqual({ username: "alice_dev", available: true });

    const taken = await request(app).get("/api/v1/profiles/check-username?username=bob_builder");
    expect(taken.status).toBe(200);
    expect(taken.body.data.available).toBe(false);

    // Duplicate username conflict -> 409
    const dup = await request(app)
      .patch("/api/v1/me")
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ username: "bob_builder" });
    expect(dup.status).toBe(409);

    // Valid update normalizes username
    const updated = await request(app)
      .patch("/api/v1/me")
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({
        username: "  Alice_Dev ",
        displayName: "Alice R.",
        headline: "Full-stack builder",
        websiteUrl: "https://rafter.com",
      });
    expect(updated.status).toBe(200);
    expect(updated.body.data.username).toBe("alice_dev");

    // Update settings
    const settingsRes = await request(app)
      .patch("/api/v1/me/settings")
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ emailNotifications: false });
    expect(settingsRes.status).toBe(200);
    expect(settingsRes.body.data.emailNotifications).toBe(false);

    // View public profile
    const pub = await request(app).get("/api/v1/profiles/alice_dev");
    expect(pub.status).toBe(200);
    expect(pub.body.data.displayName).toBe("Alice R.");
    expect(pub.body.data.settings).toBeUndefined();
  });

  it("supports posts, cursor-paginated feed, reactions, and 1-level comments", async () => {
    const { app, db } = setupTestServer();
    db.seedProfile({ id: aliceId, username: "alice", displayName: "Alice" });
    db.seedProfile({ id: bobId, username: "bob", displayName: "Bob" });
    db.addConnection(aliceId, bobId);

    const aliceToken = await signTestJwt({ sub: aliceId });
    const bobToken = await signTestJwt({ sub: bobId });

    // Create 3 posts (including 1 CONNECTIONS-only post from Bob with media)
    const p1 = await request(app)
      .post("/api/v1/posts")
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ body: "First post", visibility: "PUBLIC" });
    expect(p1.status).toBe(201);

    const p2 = await request(app)
      .post("/api/v1/posts")
      .set("Authorization", `Bearer ${bobToken}`)
      .send({
        body: "Connections update",
        visibility: "CONNECTIONS",
        media: [{ s3Key: `uploads/post_media/${bobId}/photo.png`, mediaType: "image/png", sizeBytes: 2048 }],
      });
    expect(p2.status).toBe(201);
    expect(p2.body.data.media).toHaveLength(1);

    const p3 = await request(app)
      .post("/api/v1/posts")
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ body: "Third post", visibility: "PUBLIC" });
    expect(p3.status).toBe(201);

    // Cursor pagination over feed (limit=2)
    const page1 = await request(app)
      .get("/api/v1/feed?limit=2")
      .set("Authorization", `Bearer ${aliceToken}`);
    expect(page1.status).toBe(200);
    expect(page1.body.data).toHaveLength(2);
    expect(page1.body.page.hasMore).toBe(true);

    const page2 = await request(app)
      .get(`/api/v1/feed?limit=2&cursor=${page1.body.page.nextCursor}`)
      .set("Authorization", `Bearer ${aliceToken}`);
    expect(page2.status).toBe(200);
    expect(page2.body.data).toHaveLength(1);
    expect(page2.body.page.hasMore).toBe(false);

    const targetPostId = p2.body.data.id as string;

    // Reactions: add LIKE, change to CELEBRATE (no duplicate), remove
    const r1 = await request(app)
      .put(`/api/v1/posts/${targetPostId}/reaction`)
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ reactionType: "LIKE" });
    expect(r1.status).toBe(200);
    expect(r1.body.data.total).toBe(1);
    expect(r1.body.data.viewerReaction).toBe("LIKE");

    const r2 = await request(app)
      .put(`/api/v1/posts/${targetPostId}/reaction`)
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ reactionType: "CELEBRATE" });
    expect(r2.status).toBe(200);
    expect(r2.body.data.total).toBe(1);
    expect(r2.body.data.counts.CELEBRATE).toBe(1);

    const rDel = await request(app)
      .delete(`/api/v1/posts/${targetPostId}/reaction`)
      .set("Authorization", `Bearer ${aliceToken}`);
    expect(rDel.status).toBe(200);
    expect(rDel.body.data.total).toBe(0);

    // Comments: top-level + 1-level reply + reject 2nd-level reply
    const c1 = await request(app)
      .post(`/api/v1/posts/${targetPostId}/comments`)
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ body: "Great progress!" });
    expect(c1.status).toBe(201);

    const c2 = await request(app)
      .post(`/api/v1/posts/${targetPostId}/comments`)
      .set("Authorization", `Bearer ${bobToken}`)
      .send({ body: "Thanks Alice!", parentCommentId: c1.body.data.id });
    expect(c2.status).toBe(201);

    const c3 = await request(app)
      .post(`/api/v1/posts/${targetPostId}/comments`)
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ body: "Nested too deep", parentCommentId: c2.body.data.id });
    expect(c3.status).toBe(400);

    const commentsList = await request(app)
      .get(`/api/v1/posts/${targetPostId}/comments`)
      .set("Authorization", `Bearer ${aliceToken}`);
    expect(commentsList.status).toBe(200);
    expect(commentsList.body.data).toHaveLength(2);

    // Edit and soft-delete post
    const patched = await request(app)
      .patch(`/api/v1/posts/${targetPostId}`)
      .set("Authorization", `Bearer ${bobToken}`)
      .send({ body: "Updated connections post" });
    expect(patched.status).toBe(200);

    const deleted = await request(app)
      .delete(`/api/v1/posts/${targetPostId}`)
      .set("Authorization", `Bearer ${bobToken}`);
    expect(deleted.status).toBe(204);

    const afterDelete = await request(app)
      .get(`/api/v1/posts/${targetPostId}`)
      .set("Authorization", `Bearer ${aliceToken}`);
    expect(afterDelete.status).toBe(404);
  });
});
