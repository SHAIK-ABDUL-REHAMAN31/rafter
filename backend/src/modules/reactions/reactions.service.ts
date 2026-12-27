import type { ReactionType } from "@prisma/client";
import { requireAuthenticatedUser } from "../../core/policies/authorization";
import type { AuthenticatedUser } from "../../types/express";
import type { NotificationService } from "../notifications/notifications.service";
import type { PostService } from "../posts/posts.service";
import type { ProfileRepository } from "../profiles/profiles.types";
import type { ReactionRepository, ReactionSummaryDto } from "./reactions.types";

export class ReactionService {
  constructor(
    private readonly reactionRepo: ReactionRepository,
    private readonly postService: PostService,
    private readonly profileRepo: ProfileRepository,
    private readonly notificationService?: NotificationService,
  ) {}

  async setReaction(
    postId: string,
    authUser: AuthenticatedUser | undefined,
    reactionType: ReactionType,
  ): Promise<ReactionSummaryDto> {
    const user = requireAuthenticatedUser(authUser);
    await this.profileRepo.ensureProfile(user.id, user.email);
    const post = await this.postService.assertPostAccessible(postId, user);
    const summary = await this.reactionRepo.upsertReaction(postId, user.id, reactionType);

    if (this.notificationService) {
      await this.notificationService.notify({
        recipientId: post.authorId,
        actorId: user.id,
        type: "POST_REACTION",
        entityType: "post",
        entityId: postId,
        dedupeKey: `post_react:${postId}:${user.id}`,
        payload: { reactionType },
      });
    }

    return summary;
  }

  async removeReaction(
    postId: string,
    authUser: AuthenticatedUser | undefined,
  ): Promise<ReactionSummaryDto> {
    const user = requireAuthenticatedUser(authUser);
    await this.postService.assertPostAccessible(postId, user);
    return this.reactionRepo.removeReaction(postId, user.id);
  }

  async getReactions(
    postId: string,
    viewer?: AuthenticatedUser,
  ): Promise<ReactionSummaryDto> {
    await this.postService.assertPostAccessible(postId, viewer);
    return this.reactionRepo.getSummary(postId, viewer?.id);
  }
}
