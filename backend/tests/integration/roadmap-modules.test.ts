import { randomUUID } from "node:crypto";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../../src/app";
import { parseEnv } from "../../src/config/env";
import { createLogger } from "../../src/config/logger";
import { SupabaseJwtVerifier } from "../../src/integrations/supabase/jwt-verifier";
import {
  InMemoryDatabase,
  InMemoryS3StorageClient,
  TEST_JWT_SECRET,
  TEST_SUPABASE_URL,
  createInMemoryRepositories,
  signTestJwt,
} from "../helpers/in-memory-store";

function createTestServer() {
  const db = new InMemoryDatabase();
  const repositories = createInMemoryRepositories(db);
  const config = parseEnv({
    NODE_ENV: "test",
    PORT: "4000",
    LOG_LEVEL: "silent",
    SUPABASE_URL: TEST_SUPABASE_URL,
    SUPABASE_JWT_SECRET: TEST_JWT_SECRET,
    DATABASE_URL: "postgresql://postgres:postgres@localhost:5432/postgres",
    FRONTEND_ORIGIN: "http://localhost:3000",
    RATE_LIMIT_MAX_READ: "1000",
    RATE_LIMIT_MAX_WRITE: "1000",
    RATE_LIMIT_MAX_STRICT: "1000",
  });
  const s3Client = new InMemoryS3StorageClient();
  const app = createApp({
    config,
    logger: createLogger("silent"),
    jwtVerifier: new SupabaseJwtVerifier({
      supabaseUrl: TEST_SUPABASE_URL,
      jwksUrl: `${TEST_SUPABASE_URL}/auth/v1/.well-known/jwks.json`,
      jwtSecret: TEST_JWT_SECRET,
    }),
    s3Client,
    checkReadiness: async () => true,
    repositories,
  });
  return { app, db };
}

describe("Roadmap modules (bookmarks, communities, projects, search, suggestions, signed URLs)", () => {
  it("supports profile suggestions excluding self, connected, and blocked users", async () => {
    const { app, db } = createTestServer();
    const alice = db.seedProfile({ id: randomUUID(), username: "alice", displayName: "Alice" });
    const bob = db.seedProfile({ id: randomUUID(), username: "bob", displayName: "Bob" });
    const carol = db.seedProfile({ id: randomUUID(), username: "carol", displayName: "Carol" });
    const dave = db.seedProfile({ id: randomUUID(), username: "dave", displayName: "Dave", isVerified: true });
    db.addConnection(alice.id, bob.id);
    db.addBlock(alice.id, carol.id);

    const token = await signTestJwt({ sub: alice.id });
    const res = await request(app)
      .get("/api/v1/profiles/suggestions?limit=5")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(res.body.data.map((u: { id: string }) => u.id)).toEqual([dave.id]);
  });

  it("supports saving, listing, and deleting bookmarks idempotently", async () => {
    const { app, db } = createTestServer();
    const alice = db.seedProfile({ id: randomUUID(), username: "alice" });
    const token = await signTestJwt({ sub: alice.id });
    const postId = randomUUID();

    await request(app)
      .put("/api/v1/bookmarks")
      .set("Authorization", `Bearer ${token}`)
      .send({ entityType: "POST", entityId: postId })
      .expect(200);

    // Idempotent duplicate save
    await request(app)
      .put("/api/v1/bookmarks")
      .set("Authorization", `Bearer ${token}`)
      .send({ entityType: "POST", entityId: postId })
      .expect(200);

    const list = await request(app)
      .get("/api/v1/bookmarks?entityType=POST")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(list.body.data).toHaveLength(1);
    expect(list.body.data[0].entityId).toBe(postId);

    await request(app)
      .delete(`/api/v1/bookmarks/POST/${postId}`)
      .set("Authorization", `Bearer ${token}`)
      .expect(204);

    const after = await request(app)
      .get("/api/v1/bookmarks")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);
    expect(after.body.data).toHaveLength(0);
  });

  it("supports creating, joining, and leaving communities", async () => {
    const { app, db } = createTestServer();
    const alice = db.seedProfile({ id: randomUUID(), username: "alice" });
    const bob = db.seedProfile({ id: randomUUID(), username: "bob" });
    const aliceToken = await signTestJwt({ sub: alice.id });
    const bobToken = await signTestJwt({ sub: bob.id });

    const createRes = await request(app)
      .post("/api/v1/communities")
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ name: "Web Developers", category: "Engineering", description: "Builders shipping web apps" })
      .expect(201);

    const slug = createRes.body.data.slug;
    expect(createRes.body.data.memberCount).toBe(1);
    expect(createRes.body.data.isJoined).toBe(true);

    const joinRes = await request(app)
      .post(`/api/v1/communities/${slug}/join`)
      .set("Authorization", `Bearer ${bobToken}`)
      .expect(200);
    expect(joinRes.body.data.memberCount).toBe(2);
    expect(joinRes.body.data.isJoined).toBe(true);

    const leaveRes = await request(app)
      .delete(`/api/v1/communities/${slug}/leave`)
      .set("Authorization", `Bearer ${bobToken}`)
      .expect(200);
    expect(leaveRes.body.data.memberCount).toBe(1);
    expect(leaveRes.body.data.isJoined).toBe(false);
  });

  it("supports creating projects and requesting to join", async () => {
    const { app, db } = createTestServer();
    const alice = db.seedProfile({ id: randomUUID(), username: "alice" });
    const bob = db.seedProfile({ id: randomUUID(), username: "bob" });
    const aliceToken = await signTestJwt({ sub: alice.id });
    const bobToken = await signTestJwt({ sub: bob.id });

    const createRes = await request(app)
      .post("/api/v1/projects")
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ title: "Rafter CLI", skills: ["TypeScript", "Node.js"] })
      .expect(201);

    const projectId = createRes.body.data.id;
    const joinReq = await request(app)
      .post(`/api/v1/projects/${projectId}/request-join`)
      .set("Authorization", `Bearer ${bobToken}`)
      .expect(200);

    expect(joinReq.body.data.viewerRole).toBe("PENDING");

    // Owner approves join request
    const approveRes = await request(app)
      .patch(`/api/v1/projects/${projectId}/members/${bob.id}`)
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ action: "APPROVE" })
      .expect(200);
    expect(approveRes.body.data.memberCount).toBe(2);
  });

  it("supports listing posts scoped to a community", async () => {
    const { app, db } = createTestServer();
    const alice = db.seedProfile({ id: randomUUID(), username: "alice" });
    const aliceToken = await signTestJwt({ sub: alice.id });

    const comm = await request(app)
      .post("/api/v1/communities")
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ name: "AI Builders", category: "Tech" })
      .expect(201);

    await request(app)
      .post("/api/v1/posts")
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ body: "Community post test", communityId: comm.body.data.id })
      .expect(201);

    const listRes = await request(app)
      .get(`/api/v1/communities/${comm.body.data.slug}/posts`)
      .set("Authorization", `Bearer ${aliceToken}`)
      .expect(200);

    expect(listRes.body.data).toHaveLength(1);
    expect(listRes.body.data[0].communityId).toBe(comm.body.data.id);
  });

  it("supports unified search respecting blocks and visibility", async () => {
    const { app, db } = createTestServer();
    const alice = db.seedProfile({ id: randomUUID(), username: "alice", headline: "React Engineer" });
    const bob = db.seedProfile({ id: randomUUID(), username: "bob", headline: "React Designer" });
    const blocked = db.seedProfile({ id: randomUUID(), username: "mallory", headline: "React Blocked" });
    db.addBlock(alice.id, blocked.id);

    const aliceToken = await signTestJwt({ sub: alice.id });
    const bobToken = await signTestJwt({ sub: bob.id });

    await request(app)
      .post("/api/v1/posts")
      .set("Authorization", `Bearer ${bobToken}`)
      .send({ body: "Shipping a React 19 feed today", visibility: "PUBLIC" })
      .expect(201);

    const res = await request(app)
      .get("/api/v1/search?q=React&type=all")
      .set("Authorization", `Bearer ${aliceToken}`)
      .expect(200);

    expect(res.body.data.people.some((p: { username: string }) => p.username === "bob")).toBe(true);
    expect(res.body.data.people.some((p: { username: string }) => p.username === "mallory")).toBe(false);
    expect(res.body.data.posts).toHaveLength(1);
  });

  it("resolves presigned GET urls on post media and profile avatars", async () => {
    const { app, db } = createTestServer();
    const alice = db.seedProfile({ id: randomUUID(), username: "alice" });
    const aliceToken = await signTestJwt({ sub: alice.id });
    const avatarKey = `uploads/avatar/${alice.id}/avatar.png`;
    const postKey = `uploads/post_media/${alice.id}/shot.jpg`;

    await request(app)
      .patch("/api/v1/me")
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ avatarKey, onboarded: true, skills: ["Next.js", "AWS"] })
      .expect(200);

    const meRes = await request(app)
      .get("/api/v1/me")
      .set("Authorization", `Bearer ${aliceToken}`)
      .expect(200);
    expect(meRes.body.data.avatarUrl).toContain(avatarKey);
    expect(meRes.body.data.skills).toEqual(["Next.js", "AWS"]);
    expect(meRes.body.data.onboardedAt).toBeTruthy();

    const postRes = await request(app)
      .post("/api/v1/posts")
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({
        body: "Photo post",
        media: [{ s3Key: postKey, mediaType: "image/jpeg", sizeBytes: 12345 }],
      })
      .expect(201);

    expect(postRes.body.data.media[0].url).toContain(postKey);
  });

  it("supports creating posts with polls and voting/changing votes", async () => {
    const { app, db } = createTestServer();
    const alice = db.seedProfile({ id: randomUUID(), username: "alice" });
    const bob = db.seedProfile({ id: randomUUID(), username: "bob" });
    const aliceToken = await signTestJwt({ sub: alice.id });
    const bobToken = await signTestJwt({ sub: bob.id });

    const created = await request(app)
      .post("/api/v1/posts")
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({
        body: "Best frontend stack in 2027?",
        poll: {
          options: ["Next.js", "Remix", "Astro"],
        },
      })
      .expect(201);

    const postId = created.body.data.id;
    const options = created.body.data.poll.options as Array<{ id: string; label: string }>;
    expect(options).toHaveLength(3);

    const vote1 = await request(app)
      .put(`/api/v1/posts/${postId}/poll/vote`)
      .set("Authorization", `Bearer ${bobToken}`)
      .send({ optionId: options[0].id })
      .expect(200);
    expect(vote1.body.data.totalVotes).toBe(1);
    expect(vote1.body.data.viewerVoteOptionId).toBe(options[0].id);

    // Changing vote replaces previous vote instead of double-counting
    const vote2 = await request(app)
      .put(`/api/v1/posts/${postId}/poll/vote`)
      .set("Authorization", `Bearer ${bobToken}`)
      .send({ optionId: options[2].id })
      .expect(200);
    expect(vote2.body.data.totalVotes).toBe(1);
    expect(vote2.body.data.viewerVoteOptionId).toBe(options[2].id);
    expect(vote2.body.data.options[0].voteCount).toBe(0);
    expect(vote2.body.data.options[2].voteCount).toBe(1);

    // Rejects unknown option ID
    await request(app)
      .put(`/api/v1/posts/${postId}/poll/vote`)
      .set("Authorization", `Bearer ${bobToken}`)
      .send({ optionId: randomUUID() })
      .expect(400);
  });
});
