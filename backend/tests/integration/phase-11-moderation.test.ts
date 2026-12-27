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

function createModerationApp() {
  const db = new InMemoryDatabase();
  const repositories = createInMemoryRepositories(db);
  const config = parseEnv({
    NODE_ENV: "test",
    FRONTEND_ORIGIN: "http://localhost:3000",
    SUPABASE_URL: TEST_SUPABASE_URL,
    SUPABASE_JWT_SECRET: TEST_JWT_SECRET,
    DATABASE_URL: "postgresql://postgres:postgres@localhost:5432/rafter_test",
    RATE_LIMIT_MAX_STRICT: "20",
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

  return { app, db };
}

describe("Phase 11 — Security, Moderation, Blocks, Reports, Audit & Privacy", () => {
  const aliceId = "11111111-1111-4111-8111-111111111111";
  const bobId = "22222222-2222-4222-8222-222222222222";
  const adminId = "99999999-9999-4999-8999-999999999999";

  it("supports blocking, unblocking, and prevents self-blocking", async () => {
    const { app, db } = createModerationApp();
    db.seedProfile({ id: aliceId, username: "alice", displayName: "Alice" });
    db.seedProfile({ id: bobId, username: "bob", displayName: "Bob" });

    const aliceToken = await signTestJwt({ sub: aliceId });

    // Self-block rejected -> 400
    expect(
      (await request(app).post(`/api/v1/blocks/${aliceId}`).set("Authorization", `Bearer ${aliceToken}`))
        .status,
    ).toBe(400);

    // Block Bob
    const blockRes = await request(app)
      .post(`/api/v1/blocks/${bobId}`)
      .set("Authorization", `Bearer ${aliceToken}`);
    expect(blockRes.status).toBe(201);

    const blocks = await request(app)
      .get("/api/v1/blocks")
      .set("Authorization", `Bearer ${aliceToken}`);
    expect(blocks.status).toBe(200);
    expect(blocks.body.data).toHaveLength(1);
    expect(blocks.body.data[0].blockedId).toBe(bobId);

    // Unblock Bob
    const unblockRes = await request(app)
      .delete(`/api/v1/blocks/${bobId}`)
      .set("Authorization", `Bearer ${aliceToken}`);
    expect(unblockRes.status).toBe(204);
  });

  it("enforces role-based access on reports and audit events", async () => {
    const { app, db } = createModerationApp();
    db.seedProfile({ id: aliceId, username: "alice", displayName: "Alice", role: "USER" });
    db.seedProfile({ id: bobId, username: "bob", displayName: "Bob", role: "USER" });
    db.seedProfile({ id: adminId, username: "admin", displayName: "Admin", role: "ADMIN" });

    const aliceToken = await signTestJwt({ sub: aliceId });
    const adminToken = await signTestJwt({ sub: adminId });

    // Alice submits a safety report
    const reportRes = await request(app)
      .post("/api/v1/reports")
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({
        targetType: "post",
        targetId: bobId,
        reason: "Suspicious spam links shared publicly.",
      });
    expect(reportRes.status).toBe(201);
    const reportId = reportRes.body.data.id as string;

    // Regular user cannot list reports or audit events -> 403
    expect(
      (await request(app).get("/api/v1/admin/reports").set("Authorization", `Bearer ${aliceToken}`))
        .status,
    ).toBe(403);
    expect(
      (
        await request(app)
          .get("/api/v1/admin/audit-events")
          .set("Authorization", `Bearer ${aliceToken}`)
      ).status,
    ).toBe(403);

    // Admin can list reports, resolve report, and inspect audit events
    const reportsList = await request(app)
      .get("/api/v1/admin/reports?status=OPEN")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(reportsList.status).toBe(200);
    expect(reportsList.body.data).toHaveLength(1);

    const resolved = await request(app)
      .patch(`/api/v1/admin/reports/${reportId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "RESOLVED" });
    expect(resolved.status).toBe(200);
    expect(resolved.body.data.status).toBe("RESOLVED");

    const audits = await request(app)
      .get("/api/v1/admin/audit-events")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(audits.status).toBe(200);
    expect(audits.body.data.length).toBeGreaterThanOrEqual(2);
  });

  it("deactivates account and blocks subsequent authenticated access", async () => {
    const { app, db } = createModerationApp();
    db.seedProfile({ id: aliceId, username: "alice", displayName: "Alice" });
    const aliceToken = await signTestJwt({ sub: aliceId });

    const deactivated = await request(app)
      .post("/api/v1/me/deactivate")
      .set("Authorization", `Bearer ${aliceToken}`);
    expect(deactivated.status).toBe(200);
    expect(deactivated.body.data.deactivated).toBe(true);

    // Subsequent calls with same valid JWT are rejected -> 403
    const afterDeact = await request(app)
      .get("/api/v1/me")
      .set("Authorization", `Bearer ${aliceToken}`);
    expect(afterDeact.status).toBe(403);
  });
});
