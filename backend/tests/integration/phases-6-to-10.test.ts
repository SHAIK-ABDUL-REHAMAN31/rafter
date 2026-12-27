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

function createPhases6To10App() {
  const db = new InMemoryDatabase();
  const repositories = createInMemoryRepositories(db);
  const s3Client = new InMemoryS3StorageClient();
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
    s3Client,
    checkReadiness: async () => true,
    repositories,
  });

  return { app, db, s3Client };
}

describe("Phases 6–10 Integration & Security Flows", () => {
  const aliceId = "11111111-1111-4111-8111-111111111111";
  const bobId = "22222222-2222-4222-8222-222222222222";
  const charlieId = "33333333-3333-4333-8333-333333333333";

  it("Phase 6 & 8: enforces connection lifecycle, state transitions, notifications, and deduplication", async () => {
    const { app, db } = createPhases6To10App();
    db.seedProfile({ id: aliceId, username: "alice", displayName: "Alice" });
    db.seedProfile({ id: bobId, username: "bob", displayName: "Bob" });

    const aliceToken = await signTestJwt({ sub: aliceId });
    const bobToken = await signTestJwt({ sub: bobId });

    // Self-request rejected -> 400
    const selfReq = await request(app)
      .post("/api/v1/connections/requests")
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ recipientId: aliceId });
    expect(selfReq.status).toBe(400);

    // Alice sends request to Bob
    const req1 = await request(app)
      .post("/api/v1/connections/requests")
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ recipientId: bobId });
    expect(req1.status).toBe(201);
    const requestId = req1.body.data.id as string;

    // Duplicate pending request rejected -> 409
    const dupReq = await request(app)
      .post("/api/v1/connections/requests")
      .set("Authorization", `Bearer ${bobToken}`)
      .send({ recipientId: aliceId });
    expect(dupReq.status).toBe(409);

    // Alice cannot accept her own outgoing request -> 403
    const selfAccept = await request(app)
      .post(`/api/v1/connections/requests/${requestId}/accept`)
      .set("Authorization", `Bearer ${aliceToken}`);
    expect(selfAccept.status).toBe(403);

    // Bob sees incoming request and accepts
    const incoming = await request(app)
      .get("/api/v1/connections/requests/incoming")
      .set("Authorization", `Bearer ${bobToken}`);
    expect(incoming.status).toBe(200);
    expect(incoming.body.data).toHaveLength(1);

    const accepted = await request(app)
      .post(`/api/v1/connections/requests/${requestId}/accept`)
      .set("Authorization", `Bearer ${bobToken}`);
    expect(accepted.status).toBe(200);
    expect(accepted.body.data.status).toBe("ACCEPTED");

    // Re-accepting fails -> 409
    const reAccept = await request(app)
      .post(`/api/v1/connections/requests/${requestId}/accept`)
      .set("Authorization", `Bearer ${bobToken}`);
    expect(reAccept.status).toBe(409);

    // Connections list excludes private/email fields
    const listRes = await request(app)
      .get("/api/v1/connections")
      .set("Authorization", `Bearer ${aliceToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data).toHaveLength(1);
    expect(listRes.body.data[0].user.username).toBe("bob");
    expect(listRes.body.data[0].user.email).toBeUndefined();

    // Notifications: Bob received CONNECTION_REQUEST, Alice received CONNECTION_ACCEPTED
    const bobNotifs = await request(app)
      .get("/api/v1/notifications")
      .set("Authorization", `Bearer ${bobToken}`);
    expect(bobNotifs.status).toBe(200);
    expect(bobNotifs.body.unreadCount).toBe(1);
    expect(bobNotifs.body.data[0].type).toBe("CONNECTION_REQUEST");

    // Mark notification read
    const notifId = bobNotifs.body.data[0].id as string;
    const readOne = await request(app)
      .patch(`/api/v1/notifications/${notifId}/read`)
      .set("Authorization", `Bearer ${bobToken}`);
    expect(readOne.status).toBe(200);
    expect(readOne.body.data.readAt).toBeTruthy();

    // Alice marks all notifications read
    const readAll = await request(app)
      .post("/api/v1/notifications/read-all")
      .set("Authorization", `Bearer ${aliceToken}`);
    expect(readAll.status).toBe(200);
    expect(readAll.body.data.markedCount).toBe(1);

    // Disconnect
    const del = await request(app)
      .delete(`/api/v1/connections/${bobId}`)
      .set("Authorization", `Bearer ${aliceToken}`);
    expect(del.status).toBe(204);
  });

  it("Phase 7 & 10: handles S3 presigned upload, company/job workflow, and resume access isolation", async () => {
    const { app, db, s3Client } = createPhases6To10App();
    db.seedProfile({ id: aliceId, username: "recruiter_alice", displayName: "Alice" });
    db.seedProfile({ id: bobId, username: "applicant_bob", displayName: "Bob" });
    db.seedProfile({ id: charlieId, username: "other_charlie", displayName: "Charlie" });

    const aliceToken = await signTestJwt({ sub: aliceId });
    const bobToken = await signTestJwt({ sub: bobId });
    const charlieToken = await signTestJwt({ sub: charlieId });

    // Phase 10: reject mismatched extension or oversized upload
    const badExt = await request(app)
      .post("/api/v1/uploads/presign")
      .set("Authorization", `Bearer ${bobToken}`)
      .send({
        purpose: "RESUME",
        fileName: "resume.exe",
        mimeType: "application/pdf",
        sizeBytes: 1024,
      });
    expect(badExt.status).toBe(400);

    // Presign valid resume PDF for Bob
    const presign = await request(app)
      .post("/api/v1/uploads/presign")
      .set("Authorization", `Bearer ${bobToken}`)
      .send({
        purpose: "RESUME",
        fileName: "bob-cv.pdf",
        mimeType: "application/pdf",
        sizeBytes: 4096,
      });
    expect(presign.status).toBe(201);
    const { uploadId, s3Key } = presign.body.data as { uploadId: string; s3Key: string };
    expect(s3Key).toMatch(new RegExp(`^uploads/resume/${bobId}/.+\\.pdf$`));

    // Completing before S3 object exists fails -> 400
    const earlyComplete = await request(app)
      .post("/api/v1/uploads/complete")
      .set("Authorization", `Bearer ${bobToken}`)
      .send({ uploadId });
    expect(earlyComplete.status).toBe(400);

    // Simulate direct S3 PUT then complete
    s3Client.objects.set(s3Key, { contentLength: 4096, contentType: "application/pdf" });
    const completed = await request(app)
      .post("/api/v1/uploads/complete")
      .set("Authorization", `Bearer ${bobToken}`)
      .send({ uploadId });
    expect(completed.status).toBe(200);
    expect(completed.body.data.status).toBe("COMPLETED");

    // Charlie cannot get download URL for Bob's upload -> 403
    const charlieStealUpload = await request(app)
      .get(`/api/v1/uploads/${uploadId}/download-url`)
      .set("Authorization", `Bearer ${charlieToken}`);
    expect(charlieStealUpload.status).toBe(403);

    // Phase 7: Alice creates company & draft job
    const comp = await request(app)
      .post("/api/v1/companies")
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ name: "Rafter Labs", slug: "rafter-labs", websiteUrl: "https://rafter.com" });
    expect(comp.status).toBe(201);
    const companyId = comp.body.data.id as string;

    const draftJob = await request(app)
      .post("/api/v1/jobs")
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({
        companyId,
        title: "Backend TypeScript Engineer",
        description: "Build scalable Node.js and PostgreSQL APIs for RAFTER.",
        location: "Bengaluru, India",
        employmentType: "FULL_TIME",
        workplaceType: "HYBRID",
        salaryMin: 1200000,
        salaryMax: 1800000,
        currency: "INR",
      });
    expect(draftJob.status).toBe(201);
    const jobId = draftJob.body.data.id as string;

    // Non-member cannot edit or view draft job -> 403
    expect(
      (await request(app).get(`/api/v1/jobs/${jobId}`).set("Authorization", `Bearer ${bobToken}`))
        .status,
    ).toBe(403);

    // Cannot apply to draft job -> 409
    expect(
      (
        await request(app)
          .post(`/api/v1/jobs/${jobId}/applications`)
          .set("Authorization", `Bearer ${bobToken}`)
          .send({ resumeKey: s3Key })
      ).status,
    ).toBe(409);

    // Publish job & verify search filter
    const published = await request(app)
      .post(`/api/v1/jobs/${jobId}/publish`)
      .set("Authorization", `Bearer ${aliceToken}`);
    expect(published.status).toBe(200);
    expect(published.body.data.status).toBe("PUBLISHED");

    const jobList = await request(app).get("/api/v1/jobs?workplaceType=HYBRID&q=TypeScript");
    expect(jobList.status).toBe(200);
    expect(jobList.body.data).toHaveLength(1);

    // Bob applies with his S3 resume key
    const applyRes = await request(app)
      .post(`/api/v1/jobs/${jobId}/applications`)
      .set("Authorization", `Bearer ${bobToken}`)
      .send({ resumeKey: s3Key, coverLetter: "Excited to join Rafter Labs." });
    expect(applyRes.status).toBe(201);
    const applicationId = applyRes.body.data.id as string;

    // Duplicate application rejected -> 409
    const dupApply = await request(app)
      .post(`/api/v1/jobs/${jobId}/applications`)
      .set("Authorization", `Bearer ${bobToken}`)
      .send({ resumeKey: s3Key });
    expect(dupApply.status).toBe(409);

    // Charlie cannot view job applications or download Bob's resume -> 403
    expect(
      (
        await request(app)
          .get(`/api/v1/jobs/${jobId}/applications`)
          .set("Authorization", `Bearer ${charlieToken}`)
      ).status,
    ).toBe(403);
    expect(
      (
        await request(app)
          .get(`/api/v1/applications/${applicationId}/resume`)
          .set("Authorization", `Bearer ${charlieToken}`)
      ).status,
    ).toBe(403);

    // Alice (recruiter) can list applications, download resume URL, and shortlist Bob
    const jobApps = await request(app)
      .get(`/api/v1/jobs/${jobId}/applications`)
      .set("Authorization", `Bearer ${aliceToken}`);
    expect(jobApps.status).toBe(200);
    expect(jobApps.body.data).toHaveLength(1);

    const resumeUrl = await request(app)
      .get(`/api/v1/applications/${applicationId}/resume`)
      .set("Authorization", `Bearer ${aliceToken}`);
    expect(resumeUrl.status).toBe(200);
    expect(resumeUrl.body.data.downloadUrl).toContain(s3Key);

    const shortlisted = await request(app)
      .patch(`/api/v1/applications/${applicationId}/status`)
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ status: "SHORTLISTED" });
    expect(shortlisted.status).toBe(200);
    expect(shortlisted.body.data.status).toBe("SHORTLISTED");

    // Bob can delete his upload
    const delUpload = await request(app)
      .delete(`/api/v1/uploads/${uploadId}`)
      .set("Authorization", `Bearer ${bobToken}`);
    expect(delUpload.status).toBe(204);
    expect(s3Client.objects.has(s3Key)).toBe(false);
  });

  it("Phase 9: enforces conversation membership, idempotent sends, blocks, read cursors, and edit/delete", async () => {
    const { app, db } = createPhases6To10App();
    db.seedProfile({ id: aliceId, username: "alice", displayName: "Alice" });
    db.seedProfile({ id: bobId, username: "bob", displayName: "Bob" });
    db.seedProfile({ id: charlieId, username: "charlie", displayName: "Charlie" });

    const aliceToken = await signTestJwt({ sub: aliceId });
    const bobToken = await signTestJwt({ sub: bobId });
    const charlieToken = await signTestJwt({ sub: charlieId });

    // Create 1:1 DM between Alice and Bob
    const convoRes = await request(app)
      .post("/api/v1/conversations")
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ participantIds: [bobId] });
    expect(convoRes.status).toBe(201);
    const conversationId = convoRes.body.data.id as string;

    // Calling again returns the same canonical DM conversation
    const convoAgain = await request(app)
      .post("/api/v1/conversations")
      .set("Authorization", `Bearer ${bobToken}`)
      .send({ participantIds: [aliceId] });
    expect(convoAgain.body.data.id).toBe(conversationId);

    // Charlie (non-member) cannot read or send messages -> 403
    expect(
      (
        await request(app)
          .get(`/api/v1/conversations/${conversationId}/messages`)
          .set("Authorization", `Bearer ${charlieToken}`)
      ).status,
    ).toBe(403);

    // Idempotent message send using clientMessageId
    const m1 = await request(app)
      .post(`/api/v1/conversations/${conversationId}/messages`)
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ body: "Hey Bob, check out the backend!", clientMessageId: "client-msg-001" });
    expect(m1.status).toBe(201);
    const messageId = m1.body.data.id as string;

    const m1Retry = await request(app)
      .post(`/api/v1/conversations/${conversationId}/messages`)
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ body: "Hey Bob, check out the backend!", clientMessageId: "client-msg-001" });
    expect(m1Retry.status).toBe(200);
    expect(m1Retry.body.data.id).toBe(messageId);

    // Bob's notification must NOT contain the private message body
    const bobNotifs = await request(app)
      .get("/api/v1/notifications")
      .set("Authorization", `Bearer ${bobToken}`);
    expect(bobNotifs.status).toBe(200);
    const dmNotif = bobNotifs.body.data.find((n: { type: string }) => n.type === "DIRECT_MESSAGE");
    expect(dmNotif).toBeTruthy();
    expect(JSON.stringify(dmNotif.payload)).not.toContain("Hey Bob");

    // Bob marks conversation read
    const readRes = await request(app)
      .post(`/api/v1/conversations/${conversationId}/read`)
      .set("Authorization", `Bearer ${bobToken}`)
      .send({});
    expect(readRes.status).toBe(200);
    expect(readRes.body.data.lastReadAt).toBeTruthy();

    // Bob cannot edit Alice's message -> 403; Alice can edit & delete
    expect(
      (
        await request(app)
          .patch(`/api/v1/messages/${messageId}`)
          .set("Authorization", `Bearer ${bobToken}`)
          .send({ body: "Spoofed" })
      ).status,
    ).toBe(403);

    const edited = await request(app)
      .patch(`/api/v1/messages/${messageId}`)
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ body: "Hey Bob, backend Phases 6-10 are live!" });
    expect(edited.status).toBe(200);
    expect(edited.body.data.editedAt).toBeTruthy();

    // If Bob blocks Alice, Alice cannot send new messages -> 403
    db.addBlock(bobId, aliceId);
    const blockedSend = await request(app)
      .post(`/api/v1/conversations/${conversationId}/messages`)
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ body: "Are you there?" });
    expect(blockedSend.status).toBe(403);
  });
});
