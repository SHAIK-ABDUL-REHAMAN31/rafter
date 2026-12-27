import type { UserRole } from "@prisma/client";
import type { AuthenticatedUser } from "../../types/express";
import { Errors } from "../../utils/errors";

export interface BlockLookup {
  isBlockedBetween(userA: string, userB: string): Promise<boolean>;
}

export interface CompanyMembershipLookup {
  isCompanyMember(companyId: string, userId: string): Promise<boolean>;
}

export interface JobOwnershipLookup {
  findJobOwnerInfo(jobId: string): Promise<{ companyId: string; createdBy: string } | null>;
}

/**
 * Ensures an authenticated user identity exists on the request.
 */
export function requireAuthenticatedUser(authUser?: AuthenticatedUser): AuthenticatedUser {
  if (!authUser) {
    throw Errors.unauthorized("Authentication required");
  }
  return authUser;
}

/**
 * Ensures the authenticated user holds one of the allowed server-managed roles.
 */
export function requireRole(authUser: AuthenticatedUser | undefined, allowedRoles: UserRole[]): void {
  const user = requireAuthenticatedUser(authUser);
  if (!allowedRoles.includes(user.role)) {
    throw Errors.forbidden("Insufficient role privileges");
  }
}

/**
 * Ensures the actor owns the resource (or holds MODERATOR/ADMIN privilege when permitted).
 */
export function requireResourceOwner(
  authUser: AuthenticatedUser | undefined,
  ownerId: string,
  allowModerationOverride = false,
): void {
  const user = requireAuthenticatedUser(authUser);
  if (user.id === ownerId) {
    return;
  }
  if (allowModerationOverride && (user.role === "ADMIN" || user.role === "MODERATOR")) {
    return;
  }
  throw Errors.forbidden("You do not own this resource");
}

/**
 * Ensures the actor is an authorized member of the target company.
 */
export async function requireCompanyMember(
  lookup: CompanyMembershipLookup,
  companyId: string,
  authUser: AuthenticatedUser | undefined,
): Promise<void> {
  const user = requireAuthenticatedUser(authUser);
  const isMember = await lookup.isCompanyMember(companyId, user.id);
  if (!isMember && user.role !== "ADMIN") {
    throw Errors.forbidden("Company membership required");
  }
}

/**
 * Ensures the actor owns the job or is an authorized member of the job's company.
 */
export async function requireJobOwner(
  jobLookup: JobOwnershipLookup,
  membershipLookup: CompanyMembershipLookup,
  jobId: string,
  authUser: AuthenticatedUser | undefined,
): Promise<void> {
  const user = requireAuthenticatedUser(authUser);
  const job = await jobLookup.findJobOwnerInfo(jobId);
  if (!job) {
    throw Errors.notFound("Job not found");
  }
  if (job.createdBy === user.id || user.role === "ADMIN") {
    return;
  }
  const isMember = await membershipLookup.isCompanyMember(job.companyId, user.id);
  if (!isMember) {
    throw Errors.forbidden("You are not authorized to manage this job");
  }
}

/**
 * Ensures no bidirectional block exists between two users.
 */
export async function requireNotBlocked(
  blockLookup: BlockLookup,
  actorId: string,
  targetUserId: string,
): Promise<void> {
  if (actorId === targetUserId) return;
  const blocked = await blockLookup.isBlockedBetween(actorId, targetUserId);
  if (blocked) {
    throw Errors.forbidden("Interaction is unavailable due to block settings");
  }
}
