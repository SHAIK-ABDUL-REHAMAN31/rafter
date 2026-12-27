import { PostVisibility, ProfileVisibility } from "@prisma/client";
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

function createSecurityApp(options?: {
  nodeEnv?: "development" | "test" | "production";
  maxStrict?: number;
}) {
  const db = new InMemoryDatabase();
  const repositories = createInMemoryRepositories(db);
  const config = parseEnv({
    NODE_ENV: options?.nodeEnv ?? "test",
    FRONTEND_ORIGIN: "http://localhost:3000",
    SUPABASE_URL: TEST_SUPABASE_URL,
    SUPABASE_JWT_SECRET: TEST_JWT_SECRET,
    DATABASE_URL: "postgresql://postgres:postgres@localhost:5432/rafter_test",
    RATE_LIMIT_MAX_STRICT: String(options?.maxStrict ?? 5),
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
    checkReadiness: async () => true,
    repositories,
  });

  return { app, db, repositories };
}

describe("Security, Auth, Ownership & Privacy Tests (Phases 3–5)", () => {
  const aliceId = "11111111-1111-4111-8111-111111111111";
  const bobId = "22222222-2222-4222-8222-222222222222";
  const charlieId = "33333333-3333-4333-8333-333333333333";

  it("rejects missing, malformed, expired, wrong-issuer, and query-string tokens with 401", async () => {
    const { app } = createSecurityApp();

    expect((await request(app).get("/api/v1/me")).status).toBe(401);
    expect(
      (await request(app).get("/api/v1/me").set("Authorization", "Bearer invalid.jwt")).status,
    ).toBe(401);

    const expired = await signTestJwt({ sub: aliceId, expiresIn: "-10s" });
    expect(
      (await request(app).get("/api/v1/me").set("Authorization", `Bearer ${expired}`)).status,
    ).toBe(401);

    const wrongIssuer = await signTestJwt({
      sub: aliceId,
      issuer: "https://evil.example.com/auth/v1",
    });
    expect(
      (await request(app).get("/api/v1/me").set("Authorization", `Bearer ${wrongIssuer}`)).status,
    ).toBe(401);

    const valid = await signTestJwt({ sub: aliceId });
    expect((await request(app).get(`/api/v1/me?token=${valid}`)).status).toBe(401);
  });

  it("prevents reading private profiles and editing another user's post or comment", async () => {
    const { app, db, repositories } = createSecurityApp();
    db.seedProfile({
      id: bobId,
      username: "bob",
      profileVisibility: ProfileVisibility.PRIVATE,
    });
    db.seedProfile({ id: aliceId, username: "alice" });

    const bobPost = await repositories.posts.createPost(bobId, {
      body: "Bob secret draft",
      visibility: PostVisibility.PRIVATE,
    });
    const bobComment = await repositories.comments.createComment(bobPost.id, bobId, {
      body: "Bob note",
    });

    const aliceToken = await signTestJwt({ sub: aliceId });

    expect(
      (await request(app).get("/api/v1/profiles/bob").set("Authorization", `Bearer ${aliceToken}`))
        .status,
    ).toBe(403);

    expect(
      (
        await request(app)
          .get(`/api/v1/posts/${bobPost.id}`)
          .set("Authorization", `Bearer ${aliceToken}`)
      ).status,
    ).toBe(403);

    expect(
      (
        await request(app)
          .patch(`/api/v1/posts/${bobPost.id}`)
          .set("Authorization", `Bearer ${aliceToken}`)
          .send({ body: "Hacked" })
      ).status,
    ).toBe(403);

    expect(
      (
        await request(app)
          .patch(`/api/v1/comments/${bobComment.id}`)
          .set("Authorization", `Bearer ${aliceToken}`)
          .send({ body: "Hacked comment" })
      ).status,
    ).toBe(403);
  });

  it("enforces bidirectional blocks across profiles, posts, feed, reactions, and comments", async () => {
    const { app, db, repositories } = createSecurityApp();
    db.seedProfile({ id: aliceId, username: "alice" });
    db.seedProfile({ id: bobId, username: "bob" });
    db.seedProfile({ id: charlieId, username: "charlie" });

    const bobPost = await repositories.posts.createPost(bobId, {
      body: "Bob public post",
      visibility: PostVisibility.PUBLIC,
    });
    const charliePost = await repositories.posts.createPost(charlieId, {
      body: "Charlie public post",
      visibility: PostVisibility.PUBLIC,
    });
    db.addBlock(bobId, aliceId);

    const aliceToken = await signTestJwt({ sub: aliceId });

    // Alice is blocked by Bob -> cannot view profile, post, react, or comment
    expect(
      (await request(app).get("/api/v1/profiles/bob").set("Authorization", `Bearer ${aliceToken}`))
        .status,
    ).toBe(403);

    expect(
      (
        await request(app)
          .get(`/api/v1/posts/${bobPost.id}`)
          .set("Authorization", `Bearer ${aliceToken}`)
      ).status,
    ).toBe(403);

    expect(
      (
        await request(app)
          .put(`/api/v1/posts/${bobPost.id}/reaction`)
          .set("Authorization", `Bearer ${aliceToken}`)
          .send({ reactionType: "LIKE" })
      ).status,
    ).toBe(403);

    expect(
      (
        await request(app)
          .post(`/api/v1/posts/${bobPost.id}/comments`)
          .set("Authorization", `Bearer ${aliceToken}`)
          .send({ body: "Should be blocked" })
      ).status,
    ).toBe(403);

    // Feed excludes Bob's post while keeping Charlie's post
    const feed = await request(app)
      .get("/api/v1/feed")
      .set("Authorization", `Bearer ${aliceToken}`);
    expect(feed.status).toBe(200);
    const ids = (feed.body.data as Array<{ id: string }>).map((p) => p.id);
    expect(ids).not.toContain(bobPost.id);
    expect(ids).toContain(charliePost.id);
  });

  it("rejects unknown fields (mass assignment), HTML tags, oversized bodies, and enforces rate limits", async () => {
    const { app, db } = createSecurityApp({ nodeEnv: "production", maxStrict: 2 });
    db.seedProfile({ id: aliceId, username: "alice" });
    const aliceToken = await signTestJwt({ sub: aliceId });

    // Mass assignment attempt (role in body) -> 400
    const massAssign = await request(app)
      .patch("/api/v1/me")
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ displayName: "Alice", role: "ADMIN" });
    expect(massAssign.status).toBe(400);
    expect(massAssign.body.error.code).toBe("VALIDATION_ERROR");

    // HTML tag in post body -> 400
    const htmlPost = await request(app)
      .post("/api/v1/posts")
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ body: "<img src=x onerror=alert(1)>" });
    expect(htmlPost.status).toBe(400);

    // Oversized body (>256kb) -> 413
    const hugeBody = "a".repeat(300 * 1024);
    const tooLarge = await request(app)
      .post("/api/v1/posts")
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ body: hugeBody });
    expect(tooLarge.status).toBe(413);

    // Rate limiting on check-username (maxStrict = 2)
    await request(app).get("/api/v1/profiles/check-username?username=name_one");
    await request(app).get("/api/v1/profiles/check-username?username=name_two");
    const limited = await request(app).get("/api/v1/profiles/check-username?username=name_three");
    expect(limited.status).toBe(429);
    expect(limited.body.error.code).toBe("RATE_LIMITED");
  });
});
