import type { SESClient } from "@aws-sdk/client-ses";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { createApp } from "../../src/app";
import { parseEnv } from "../../src/config/env";
import { createLogger } from "../../src/config/logger";
import {
  renderEmailTemplate,
  SesEmailDispatcher,
} from "../../src/integrations/email/email.service";
import { SupabaseJwtVerifier } from "../../src/integrations/supabase/jwt-verifier";
import {
  createInMemoryRepositories,
  InMemoryDatabase,
  InMemoryS3StorageClient,
  signTestJwt,
  TEST_JWT_SECRET,
  TEST_SUPABASE_URL,
} from "../helpers/in-memory-store";

function createTestApp() {
  const db = new InMemoryDatabase();
  const repositories = createInMemoryRepositories(db);
  const config = parseEnv({
    NODE_ENV: "test",
    FRONTEND_ORIGIN: "http://localhost:3000",
    SUPABASE_URL: TEST_SUPABASE_URL,
    SUPABASE_JWT_SECRET: TEST_JWT_SECRET,
    DATABASE_URL: "postgresql://postgres:postgres@localhost:5432/rafter_test",
    AWS_REGION: "ap-south-1",
    S3_BUCKET_NAME: "rafter-test-bucket",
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

describe("AWS Deployment Handbook Sections 6 & 8 (Events, Courses, SES)", () => {
  const aliceId = "11111111-1111-4111-8111-111111111111";
  const bobId = "22222222-2222-4222-8222-222222222222";
  const charlieId = "33333333-3333-4333-8333-333333333333";

  it("Section 6: enforces Event lifecycle, capacity limits, registration, cancellation, and draft isolation", async () => {
    const { app, db } = createTestApp();
    db.seedProfile({ id: aliceId, username: "alice", displayName: "Alice" });
    db.seedProfile({ id: bobId, username: "bob", displayName: "Bob" });
    db.seedProfile({ id: charlieId, username: "charlie", displayName: "Charlie" });

    const aliceToken = await signTestJwt({ sub: aliceId });
    const bobToken = await signTestJwt({ sub: bobId });
    const charlieToken = await signTestJwt({ sub: charlieId });

    // Create draft event with capacity 1
    const created = await request(app)
      .post("/api/v1/events")
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({
        title: "Rafter Hackathon 2027",
        description: "Build, innovate, and ship with founders and engineers.",
        location: "Bengaluru + Online",
        startsAt: "2027-01-20T09:00:00.000Z",
        endsAt: "2027-01-22T18:00:00.000Z",
        capacity: 1,
      });
    expect(created.status).toBe(201);
    const eventId = created.body.data.id as string;

    // Non-creator cannot view draft event -> 403
    expect(
      (await request(app).get(`/api/v1/events/${eventId}`).set("Authorization", `Bearer ${bobToken}`))
        .status,
    ).toBe(403);

    // Non-creator cannot edit -> 403
    expect(
      (
        await request(app)
          .patch(`/api/v1/events/${eventId}`)
          .set("Authorization", `Bearer ${bobToken}`)
          .send({ title: "Hijacked" })
      ).status,
    ).toBe(403);

    // Publish event
    const published = await request(app)
      .post(`/api/v1/events/${eventId}/publish`)
      .set("Authorization", `Bearer ${aliceToken}`);
    expect(published.status).toBe(200);
    expect(published.body.data.status).toBe("PUBLISHED");

    // List published events
    const list = await request(app).get("/api/v1/events?q=Hackathon");
    expect(list.status).toBe(200);
    expect(list.body.data).toHaveLength(1);

    // Bob registers (fills capacity 1/1)
    const regBob = await request(app)
      .post(`/api/v1/events/${eventId}/registrations`)
      .set("Authorization", `Bearer ${bobToken}`);
    expect(regBob.status).toBe(200);
    expect(regBob.body.data.registeredCount).toBe(1);
    expect(regBob.body.data.viewerRegistrationStatus).toBe("REGISTERED");

    // Charlie hits capacity limit -> 409
    const regCharlie = await request(app)
      .post(`/api/v1/events/${eventId}/registrations`)
      .set("Authorization", `Bearer ${charlieToken}`);
    expect(regCharlie.status).toBe(409);

    // Bob cancels -> Charlie can now register
    const cancelBob = await request(app)
      .delete(`/api/v1/events/${eventId}/registrations`)
      .set("Authorization", `Bearer ${bobToken}`);
    expect(cancelBob.status).toBe(200);
    expect(cancelBob.body.data.registeredCount).toBe(0);

    const regCharlieAfter = await request(app)
      .post(`/api/v1/events/${eventId}/registrations`)
      .set("Authorization", `Bearer ${charlieToken}`);
    expect(regCharlieAfter.status).toBe(200);
    expect(regCharlieAfter.body.data.registeredCount).toBe(1);
  });

  it("Section 6: enforces Course CRUD, publish flow, filters, and ownership", async () => {
    const { app, db } = createTestApp();
    db.seedProfile({ id: aliceId, username: "alice", displayName: "Alice" });
    db.seedProfile({ id: bobId, username: "bob", displayName: "Bob" });

    const aliceToken = await signTestJwt({ sub: aliceId });
    const bobToken = await signTestJwt({ sub: bobId });

    const created = await request(app)
      .post("/api/v1/courses")
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({
        title: "TypeScript Backend Mastery",
        description: "Learn Express, Prisma, PostgreSQL, and AWS ECS deployment.",
        category: "backend",
        level: "intermediate",
      });
    expect(created.status).toBe(201);
    const courseId = created.body.data.id as string;

    // Draft hidden from non-creator -> 403
    expect(
      (await request(app).get(`/api/v1/courses/${courseId}`).set("Authorization", `Bearer ${bobToken}`))
        .status,
    ).toBe(403);

    // Publish
    const pub = await request(app)
      .post(`/api/v1/courses/${courseId}/publish`)
      .set("Authorization", `Bearer ${aliceToken}`);
    expect(pub.status).toBe(200);
    expect(pub.body.data.status).toBe("PUBLISHED");

    // Filter by category and level
    const list = await request(app).get("/api/v1/courses?category=backend&level=intermediate");
    expect(list.status).toBe(200);
    expect(list.body.data).toHaveLength(1);
  });

  it("Section 8: renders escaped SES email templates and handles sends/failures safely", async () => {
    const rendered = renderEmailTemplate({
      toUserId: aliceId,
      toEmail: "alice@rafter.dev",
      template: "JOB_APPLICATION",
      subject: "New Application",
      variables: { note: "<script>alert(1)</script>" },
    });
    expect(rendered.text).toContain("A new job application was received on RAFTER.");
    expect(rendered.html).not.toContain("<script>");
    expect(rendered.html).toContain("&lt;script&gt;");

    const sendMock = vi.fn().mockResolvedValueOnce({ MessageId: "msg-1" });
    const sesClient = { send: sendMock } as unknown as SESClient;
    const dispatcher = new SesEmailDispatcher(
      { enabled: true, region: "ap-south-1", fromEmail: "no-reply@rafter.com" },
      createLogger("silent"),
      sesClient,
    );

    // Skips when toEmail missing
    await dispatcher.enqueue({
      toUserId: aliceId,
      template: "WELCOME",
      subject: "Welcome",
      variables: {},
    });
    expect(sendMock).not.toHaveBeenCalled();

    // Sends when toEmail is present
    await dispatcher.enqueue({
      toUserId: aliceId,
      toEmail: "alice@rafter.dev",
      template: "WELCOME",
      subject: "Welcome to RAFTER",
      variables: { name: "Alice" },
    });
    expect(sendMock).toHaveBeenCalledTimes(1);

    // Swallows SES errors cleanly without crashing user request
    sendMock.mockRejectedValueOnce(new Error("SES throttling"));
    await expect(
      dispatcher.enqueue({
        toUserId: aliceId,
        toEmail: "alice@rafter.dev",
        template: "WELCOME",
        subject: "Welcome again",
        variables: {},
      }),
    ).resolves.toBeUndefined();
  });
});
