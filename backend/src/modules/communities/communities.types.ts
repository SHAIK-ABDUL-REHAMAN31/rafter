import type { CommunityRole } from "@prisma/client";

export interface CommunityRecord {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  coverKey: string | null;
  avatarKey: string | null;
  createdBy: string;
  isPrivate: boolean;
  memberCount: number;
  viewerRole: CommunityRole | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CommunityDto {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  coverKey: string | null;
  coverUrl: string | null;
  avatarKey: string | null;
  avatarUrl: string | null;
  createdBy: string;
  isPrivate: boolean;
  memberCount: number;
  viewerRole: CommunityRole | null;
  isJoined: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCommunityInput {
  name: string;
  slug?: string;
  description?: string;
  category?: string;
  isPrivate?: boolean;
}

export interface UpdateCommunityInput {
  name?: string;
  description?: string;
  category?: string;
  isPrivate?: boolean;
  coverKey?: string | null;
  avatarKey?: string | null;
}

export interface CommunityRepository {
  createCommunity(creatorId: string, input: CreateCommunityInput & { slug: string }): Promise<CommunityRecord>;
  findByIdentifier(idOrSlug: string, viewerId?: string): Promise<CommunityRecord | null>;
  listCommunities(options: {
    viewerId?: string;
    q?: string;
    category?: string;
    limit: number;
    cursor?: { createdAt: Date; id: string };
  }): Promise<CommunityRecord[]>;
  updateCommunity(id: string, input: UpdateCommunityInput, viewerId?: string): Promise<CommunityRecord>;
  joinCommunity(communityId: string, userId: string): Promise<CommunityRecord>;
  leaveCommunity(communityId: string, userId: string): Promise<CommunityRecord>;
  isMember(communityId: string, userId: string): Promise<boolean>;
}
