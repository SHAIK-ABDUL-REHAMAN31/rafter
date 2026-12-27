import { describe, expect, it } from "vitest";
import {
  requireAuthenticatedUser,
  requireCompanyMember,
  requireJobOwner,
  requireNotBlocked,
  requireResourceOwner,
  requireRole,
} from "../../src/core/policies/authorization";

describe("Authorization Policy Helpers (Phase 3)", () => {
  const userA = { id: "11111111-1111-4111-8111-111111111111", role: "USER" as const };
  const userB = { id: "22222222-2222-4222-8222-222222222222", role: "USER" as const };
  const admin = { id: "33333333-3333-4333-8333-333333333333", role: "ADMIN" as const };

  it("enforces authentication and roles", () => {
    expect(() => requireAuthenticatedUser(undefined)).toThrow(/Authentication required/);
    expect(requireAuthenticatedUser(userA)).toEqual(userA);
    expect(() => requireRole(userA, ["ADMIN"])).toThrow(/Insufficient role privileges/);
    expect(() => requireRole(admin, ["ADMIN", "MODERATOR"])).not.toThrow();
  });

  it("enforces resource ownership with optional moderation override", () => {
    expect(() => requireResourceOwner(userA, userA.id)).not.toThrow();
    expect(() => requireResourceOwner(userA, userB.id)).toThrow(/do not own/);
    expect(() => requireResourceOwner(admin, userB.id, false)).toThrow(/do not own/);
    expect(() => requireResourceOwner(admin, userB.id, true)).not.toThrow();
  });

  it("enforces company membership and job ownership", async () => {
    const memberLookup = {
      async isCompanyMember(companyId: string, userId: string) {
        return companyId === "comp-1" && userId === userA.id;
      },
    };
    const jobLookup = {
      async findJobOwnerInfo(jobId: string) {
        return jobId === "job-1" ? { companyId: "comp-1", createdBy: userA.id } : null;
      },
    };

    await expect(requireCompanyMember(memberLookup, "comp-1", userA)).resolves.toBeUndefined();
    await expect(requireCompanyMember(memberLookup, "comp-1", userB)).rejects.toThrow(/membership/);
    await expect(requireJobOwner(jobLookup, memberLookup, "job-1", userB)).rejects.toThrow(/authorized/);
    await expect(requireJobOwner(jobLookup, memberLookup, "job-1", userA)).resolves.toBeUndefined();
  });

  it("rejects blocked interactions", async () => {
    const blockLookup = {
      async isBlockedBetween(a: string, b: string) {
        return (a === userA.id && b === userB.id) || (a === userB.id && b === userA.id);
      },
    };

    await expect(requireNotBlocked(blockLookup, userA.id, userB.id)).rejects.toThrow(/block/);
    await expect(requireNotBlocked(blockLookup, userA.id, admin.id)).resolves.toBeUndefined();
  });
});
