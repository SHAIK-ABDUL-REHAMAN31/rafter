import type { AuthenticatedUser } from "../../types/express";
import type { ProfileRepository } from "../profiles/profiles.types";
import type {
  SearchEntityType,
  SearchRepository,
  UnifiedSearchResultDto,
} from "./search.types";

export class SearchService {
  constructor(
    private readonly searchRepo: SearchRepository,
    private readonly profileRepo: ProfileRepository,
  ) {}

  async search(
    viewer: AuthenticatedUser | undefined,
    query: { q: string; type: SearchEntityType; limit: number },
  ): Promise<UnifiedSearchResultDto> {
    let blockedUserIds: string[] = [];
    let connectedUserIds: string[] = [];

    if (viewer) {
      [blockedUserIds, connectedUserIds] = await Promise.all([
        this.profileRepo.getBlockedUserIds(viewer.id),
        this.profileRepo.getAcceptedConnectionIds(viewer.id),
      ]);
    }

    return this.searchRepo.search({
      q: query.q,
      type: query.type,
      limit: query.limit,
      viewerId: viewer?.id,
      blockedUserIds,
      connectedUserIds,
    });
  }
}
