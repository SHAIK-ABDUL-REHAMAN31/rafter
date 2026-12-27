import { requireAuthenticatedUser, requireNotBlocked } from "../../core/policies/authorization";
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

export function toPublicProfileDto(profile: ProfileRecord): PublicProfileDto {
  return {
    id: profile.id,
    username: profile.username,
    displayName: profile.displayName,
    headline: profile.headline,
    bio: profile.bio,
    avatarKey: profile.avatarKey,
    coverKey: profile.coverKey,
    location: profile.location,
    websiteUrl: profile.websiteUrl,
    profileVisibility: profile.profileVisibility,
    createdAt: profile.createdAt.toISOString(),
  };
}

function toMyProfileDto(
  profile: ProfileRecord,
  settings: UserSettingsRecord,
): MyProfileDto {
  return {
    ...toPublicProfileDto(profile),
    role: profile.role,
    settings: {
      emailNotifications: settings.emailNotifications,
      pushNotifications: settings.pushNotifications,
      privacySettings: settings.privacySettings,
    },
  };
}

export class ProfileService {
  constructor(private readonly repo: ProfileRepository) {}

  async getMe(authUser: AuthenticatedUser | undefined): Promise<MyProfileDto> {
    const user = requireAuthenticatedUser(authUser);
    const { profile, settings } = await this.repo.ensureProfile(user.id, user.email);
    if (!profile.isActive) {
      throw Errors.forbidden("Account is deactivated");
    }
    return toMyProfileDto(profile, settings);
  }

  async updateMe(
    authUser: AuthenticatedUser | undefined,
    input: UpdateProfileInput,
  ): Promise<MyProfileDto> {
    const user = requireAuthenticatedUser(authUser);
    const { profile, settings } = await this.repo.ensureProfile(user.id, user.email);
    if (!profile.isActive) {
      throw Errors.forbidden("Account is deactivated");
    }

    if (input.username) {
      const normalized = normalizeUsername(input.username);
      const taken = await this.repo.isUsernameTaken(normalized, user.id);
      if (taken) {
        throw Errors.conflict("Username is already taken");
      }
      input = { ...input, username: normalized };
    }

    if (input.avatarKey && !input.avatarKey.startsWith(`uploads/avatar/${user.id}/`)) {
      throw Errors.forbidden("Avatar key does not belong to the authenticated user");
    }
    if (input.coverKey && !input.coverKey.startsWith(`uploads/cover/${user.id}/`)) {
      throw Errors.forbidden("Cover key does not belong to the authenticated user");
    }

    const updated = await this.repo.updateProfile(user.id, input);
    return toMyProfileDto(updated, settings);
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

    return toPublicProfileDto(target);
  }
}
