import type { ProfileVisibility, UserRole } from "@prisma/client";
import type { AuthRoleLookup } from "../../middleware/auth.middleware";
import type { BlockLookup } from "../../core/policies/authorization";

export interface ProfileRecord {
  id: string;
  username: string;
  displayName: string;
  headline: string;
  bio: string;
  skills: string[];
  isVerified: boolean;
  onboardedAt: Date | null;
  avatarKey: string | null;
  coverKey: string | null;
  location: string | null;
  websiteUrl: string | null;
  profileVisibility: ProfileVisibility;
  role: UserRole;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserSettingsRecord {
  userId: string;
  emailNotifications: boolean;
  pushNotifications: boolean;
  privacySettings: Record<string, boolean | string>;
  createdAt: Date;
  updatedAt: Date;
}

export interface PublicProfileDto {
  id: string;
  username: string;
  displayName: string;
  headline: string;
  bio: string;
  skills: string[];
  isVerified: boolean;
  onboardedAt: string | null;
  avatarKey: string | null;
  avatarUrl: string | null;
  coverKey: string | null;
  coverUrl: string | null;
  location: string | null;
  websiteUrl: string | null;
  profileVisibility: ProfileVisibility;
  createdAt: string;
}

export interface MyProfileDto extends PublicProfileDto {
  role: UserRole;
  settings: {
    emailNotifications: boolean;
    pushNotifications: boolean;
    privacySettings: Record<string, boolean | string>;
  };
}

export interface UpdateProfileInput {
  username?: string;
  displayName?: string;
  headline?: string;
  bio?: string;
  skills?: string[];
  onboardedAt?: Date | null;
  avatarKey?: string | null;
  coverKey?: string | null;
  location?: string | null;
  websiteUrl?: string | null;
  profileVisibility?: ProfileVisibility;
}

export interface UpdateSettingsInput {
  emailNotifications?: boolean;
  pushNotifications?: boolean;
  privacySettings?: Record<string, boolean | string>;
}

export interface ProfileRepository extends AuthRoleLookup, BlockLookup {
  findById(id: string): Promise<ProfileRecord | null>;
  findByUsername(username: string): Promise<ProfileRecord | null>;
  findByIdentifier(usernameOrId: string): Promise<ProfileRecord | null>;
  ensureProfile(userId: string, email?: string): Promise<{
    profile: ProfileRecord;
    settings: UserSettingsRecord;
  }>;
  getSettings(userId: string): Promise<UserSettingsRecord | null>;
  updateProfile(userId: string, input: UpdateProfileInput): Promise<ProfileRecord>;
  updateSettings(userId: string, input: UpdateSettingsInput): Promise<UserSettingsRecord>;
  isUsernameTaken(username: string, excludeUserId?: string): Promise<boolean>;
  areConnected(userA: string, userB: string): Promise<boolean>;
  getAcceptedConnectionIds(userId: string): Promise<string[]>;
  getBlockedUserIds(userId: string): Promise<string[]>;
  listSuggestions(options: {
    excludeUserIds: string[];
    limit: number;
  }): Promise<ProfileRecord[]>;
}
