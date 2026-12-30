import { CommunityRole } from "@prisma/client";
import { requireAuthenticatedUser } from "../../core/policies/authorization";
import { SignedUrlResolver } from "../../integrations/s3/signed-url-resolver";
import type { AuthenticatedUser } from "../../types/express";
import { Errors } from "../../utils/errors";
import {
  buildPaginatedResult,
  decodeCursor,
  type PaginatedResult,
} from "../../utils/pagination";
import type { ProfileRepository } from "../profiles/profiles.types";
import type {
  CommunityDto,
  CommunityRecord,
  CommunityRepository,
  CreateCommunityInput,
  UpdateCommunityInput,
} from "./communities.types";

function slugify(value: string): string {
  const base = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
  return base.length >= 2 ? base : `community-${Date.now().toString(36)}`;
}

export class CommunityService {
  constructor(
    private readonly communityRepo: CommunityRepository,
    private readonly profileRepo: ProfileRepository,
    private readonly urlResolver: SignedUrlResolver = new SignedUrlResolver(),
  ) {}

  private async toDto(record: CommunityRecord): Promise<CommunityDto> {
    const [coverUrl, avatarUrl] = await Promise.all([
      this.urlResolver.resolve(record.coverKey),
      this.urlResolver.resolve(record.avatarKey),
    ]);
    return {
      id: record.id,
      name: record.name,
      slug: record.slug,
      description: record.description,
      category: record.category,
      coverKey: record.coverKey,
      coverUrl,
      avatarKey: record.avatarKey,
      avatarUrl,
      createdBy: record.createdBy,
      isPrivate: record.isPrivate,
      memberCount: record.memberCount,
      viewerRole: record.viewerRole,
      isJoined: record.viewerRole !== null,
      createdAt: record.createdAt.toISOString(),
      updatedAt: record.updatedAt.toISOString(),
    };
  }

  async createCommunity(
    authUser: AuthenticatedUser | undefined,
    input: CreateCommunityInput,
  ): Promise<CommunityDto> {
    const user = requireAuthenticatedUser(authUser);
    await this.profileRepo.ensureProfile(user.id, user.email);
    const slug = input.slug ? slugify(input.slug) : slugify(input.name);
    const created = await this.communityRepo.createCommunity(user.id, {
      ...input,
      slug,
    });
    return this.toDto(created);
  }

  async getCommunity(
    idOrSlug: string,
    viewer?: AuthenticatedUser,
  ): Promise<CommunityDto> {
    const found = await this.communityRepo.findByIdentifier(idOrSlug, viewer?.id);
    if (!found) {
      throw Errors.notFound("Community not found");
    }
    return this.toDto(found);
  }

  async listCommunities(
    viewer: AuthenticatedUser | undefined,
    query: { q?: string; category?: string; limit: number; cursor?: string },
  ): Promise<PaginatedResult<CommunityDto>> {
    const cursor = query.cursor ? decodeCursor(query.cursor) : undefined;
    const rows = await this.communityRepo.listCommunities({
      viewerId: viewer?.id,
      q: query.q,
      category: query.category,
      limit: query.limit,
      cursor,
    });
    const pageResult = buildPaginatedResult(rows, query.limit);
    return {
      data: await Promise.all(pageResult.data.map((row) => this.toDto(row))),
      page: pageResult.page,
    };
  }

  async updateCommunity(
    idOrSlug: string,
    authUser: AuthenticatedUser | undefined,
    input: UpdateCommunityInput,
  ): Promise<CommunityDto> {
    const user = requireAuthenticatedUser(authUser);
    const existing = await this.communityRepo.findByIdentifier(idOrSlug, user.id);
    if (!existing) {
      throw Errors.notFound("Community not found");
    }
    const isAdmin =
      existing.createdBy === user.id ||
      existing.viewerRole === CommunityRole.ADMIN ||
      user.role === "ADMIN" ||
      user.role === "MODERATOR";
    if (!isAdmin) {
      throw Errors.forbidden("Only community admins can update this community");
    }
    const updated = await this.communityRepo.updateCommunity(existing.id, input, user.id);
    return this.toDto(updated);
  }

  async joinCommunity(
    idOrSlug: string,
    authUser: AuthenticatedUser | undefined,
  ): Promise<CommunityDto> {
    const user = requireAuthenticatedUser(authUser);
    await this.profileRepo.ensureProfile(user.id, user.email);
    const existing = await this.communityRepo.findByIdentifier(idOrSlug, user.id);
    if (!existing) {
      throw Errors.notFound("Community not found");
    }
    const updated = await this.communityRepo.joinCommunity(existing.id, user.id);
    return this.toDto(updated);
  }

  async leaveCommunity(
    idOrSlug: string,
    authUser: AuthenticatedUser | undefined,
  ): Promise<CommunityDto> {
    const user = requireAuthenticatedUser(authUser);
    const existing = await this.communityRepo.findByIdentifier(idOrSlug, user.id);
    if (!existing) {
      throw Errors.notFound("Community not found");
    }
    if (existing.createdBy === user.id) {
      throw Errors.badRequest("Community creator cannot leave their own community");
    }
    const updated = await this.communityRepo.leaveCommunity(existing.id, user.id);
    return this.toDto(updated);
  }
}
