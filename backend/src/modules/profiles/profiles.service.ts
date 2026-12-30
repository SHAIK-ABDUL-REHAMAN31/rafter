import { requireAuthenticatedUser, requireNotBlocked } from "../../core/policies/authorization";
import { SignedUrlResolver } from "../../integrations/s3/signed-url-resolver";
import type { AuthenticatedUser } from "../../types/express";
import { Errors } from "../../utils/errors";
import { normalizeUsername } from "../../utils/sanitize";
import type {
  MyProfileDto,
  ProfileRecord,
  ProfileRepository,
  PublicProfileDto,
  UpdateProfileInput,
  UpdateSettingsInput,
  UserSettingsRecord,
} from "./profiles.types";

export function toPublicProfileDto(
  profile: ProfileRecord,
  resolvedUrls?: { avatarUrl?: string | null; coverUrl?: string | null },
): PublicProfileDto {
  return {
    id: profile.id,
    username: profile.username,
    displayName: profile.displayName,
    headline: profile.headline,
    bio: profile.bio,
    skills: profile.skills,
    isVerified: profile.isVerified,
    onboardedAt: profile.onboardedAt ? profile.onboardedAt.toISOString() : null,
    avatarKey: profile.avatarKey,
    avatarUrl: resolvedUrls?.avatarUrl ?? null,
    coverKey: profile.coverKey,
    coverUrl: resolvedUrls?.coverUrl ?? null,
    location: profile.location,
    websiteUrl: profile.websiteUrl,
    profileVisibility: profile.profileVisibility,
    createdAt: profile.createdAt.toISOString(),
  };
}

function toMyProfileDto(
  profile: ProfileRecord,
  settings: UserSettingsRecord,
  resolvedUrls?: { avatarUrl?: string | null; coverUrl?: string | null },
): MyProfileDto {
  return {
    ...toPublicProfileDto(profile, resolvedUrls),
    role: profile.role,
    settings: {
      emailNotifications: settings.emailNotifications,
      pushNotifications: settings.pushNotifications,
      privacySettings: settings.privacySettings,
    },
  };
}

export class ProfileService {
  constructor(
    private readonly repo: ProfileRepository,
    private readonly urlResolver: SignedUrlResolver = new SignedUrlResolver(),
  ) {}

  private async mapPublic(profile: ProfileRecord): Promise<PublicProfileDto> {
    const [avatarUrl, coverUrl] = await Promise.all([
      this.urlResolver.resolve(profile.avatarKey),
      this.urlResolver.resolve(profile.coverKey),
    ]);
    return toPublicProfileDto(profile, { avatarUrl, coverUrl });
  }

  private async mapMe(
    profile: ProfileRecord,
    settings: UserSettingsRecord,
  ): Promise<MyProfileDto> {
    const [avatarUrl, coverUrl] = await Promise.all([
      this.urlResolver.resolve(profile.avatarKey),
      this.urlResolver.resolve(profile.coverKey),
    ]);
    return toMyProfileDto(profile, settings, { avatarUrl, coverUrl });
  }

  async getMe(authUser: AuthenticatedUser | undefined): Promise<MyProfileDto> {
    const user = requireAuthenticatedUser(authUser);
    const { profile, settings } = await this.repo.ensureProfile(user.id, user.email);
    if (!profile.isActive) {
      throw Errors.forbidden("Account is deactivated");
    }
    return this.mapMe(profile, settings);
  }

  async updateMe(
    authUser: AuthenticatedUser | undefined,
    input: UpdateProfileInput & { onboarded?: boolean },
  ): Promise<MyProfileDto> {
    const user = requireAuthenticatedUser(authUser);
    const { profile, settings } = await this.repo.ensureProfile(user.id, user.email);
    if (!profile.isActive) {
      throw Errors.forbidden("Account is deactivated");
    }

    const { onboarded, ...rest } = input;
    let payload: UpdateProfileInput = { ...rest };

    if (payload.username) {
      const normalized = normalizeUsername(payload.username);
      const taken = await this.repo.isUsernameTaken(normalized, user.id);
      if (taken) {
        throw Errors.conflict("Username is already taken");
      }
      payload = { ...payload, username: normalized };
    }

    if (onboarded === true && !profile.onboardedAt) {
      payload = { ...payload, onboardedAt: new Date() };
    }

    if (payload.avatarKey && !payload.avatarKey.startsWith(`uploads/avatar/${user.id}/`)) {
      throw Errors.forbidden("Avatar key does not belong to the authenticated user");
    }
    if (payload.coverKey && !payload.coverKey.startsWith(`uploads/cover/${user.id}/`)) {
      throw Errors.forbidden("Cover key does not belong to the authenticated user");
    }

    const updated = await this.repo.updateProfile(user.id, payload);
    return this.mapMe(updated, settings);
  }

  async listSuggestions(
    viewer: AuthenticatedUser | undefined,
    limit: number,
  ): Promise<PublicProfileDto[]> {
    const excludeSet = new Set<string>();
    if (viewer) {
      excludeSet.add(viewer.id);
      const [connectedIds, blockedIds] = await Promise.all([
        this.repo.getAcceptedConnectionIds(viewer.id),
        this.repo.getBlockedUserIds(viewer.id),
      ]);
      for (const id of connectedIds) excludeSet.add(id);
      for (const id of blockedIds) excludeSet.add(id);
    }

    const rows = await this.repo.listSuggestions({
      excludeUserIds: Array.from(excludeSet),
      limit,
    });
    return Promise.all(rows.map((row) => this.mapPublic(row)));
  }

  async updateMySettings(
    authUser: AuthenticatedUser | undefined,
    input: UpdateSettingsInput,
  ): Promise<MyProfileDto["settings"]> {
    const user = requireAuthenticatedUser(authUser);
    await this.repo.ensureProfile(user.id, user.email);
    const updated = await this.repo.updateSettings(user.id, input);
    return {
      emailNotifications: updated.emailNotifications,
      pushNotifications: updated.pushNotifications,
      privacySettings: updated.privacySettings,
    };
  }

  async checkUsernameAvailability(
    username: string,
    viewer?: AuthenticatedUser,
  ): Promise<{ username: string; available: boolean }> {
    const normalized = normalizeUsername(username);
    const taken = await this.repo.isUsernameTaken(normalized, viewer?.id);
    return {
      username: normalized,
      available: !taken,
    };
  }

  async getPublicProfile(
    identifier: string,
    viewer?: AuthenticatedUser,
  ): Promise<PublicProfileDto> {
    const target = await this.repo.findByIdentifier(identifier);
    if (!target || !target.isActive) {
      throw Errors.notFound("Profile not found");
    }

    if (viewer) {
      await requireNotBlocked(this.repo, viewer.id, target.id);
    }

    const isOwner = viewer?.id === target.id;
    if (!isOwner) {
      if (target.profileVisibility === "PRIVATE") {
        throw Errors.forbidden("This profile is private");
      }
      if (target.profileVisibility === "CONNECTIONS") {
        if (!viewer) {
          throw Errors.forbidden("This profile is visible to connections only");
        }
        const connected = await this.repo.areConnected(viewer.id, target.id);
        if (!connected) {
          throw Errors.forbidden("This profile is visible to connections only");
        }
      }
    }

    return this.mapPublic(target);
  }
}
