import type { BookmarkEntityType } from "@prisma/client";
import { requireAuthenticatedUser } from "../../core/policies/authorization";
import type { AuthenticatedUser } from "../../types/express";
import {
  buildPaginatedResult,
  decodeCursor,
  type PaginatedResult,
} from "../../utils/pagination";
import type { ProfileRepository } from "../profiles/profiles.types";
import type {
  BookmarkDto,
  BookmarkRecord,
  BookmarkRepository,
} from "./bookmarks.types";

function toBookmarkDto(record: BookmarkRecord): BookmarkDto {
  return {
    id: record.id,
    entityType: record.entityType,
    entityId: record.entityId,
    createdAt: record.createdAt.toISOString(),
  };
}

export class BookmarkService {
  constructor(
    private readonly bookmarkRepo: BookmarkRepository,
    private readonly profileRepo: ProfileRepository,
  ) {}

  async saveBookmark(
    authUser: AuthenticatedUser | undefined,
    entityType: BookmarkEntityType,
    entityId: string,
  ): Promise<BookmarkDto> {
    const user = requireAuthenticatedUser(authUser);
    await this.profileRepo.ensureProfile(user.id, user.email);
    const saved = await this.bookmarkRepo.upsertBookmark(user.id, entityType, entityId);
    return toBookmarkDto(saved);
  }

  async removeBookmark(
    authUser: AuthenticatedUser | undefined,
    entityType: BookmarkEntityType,
    entityId: string,
  ): Promise<void> {
    const user = requireAuthenticatedUser(authUser);
    await this.bookmarkRepo.removeBookmark(user.id, entityType, entityId);
  }

  async listBookmarks(
    authUser: AuthenticatedUser | undefined,
    query: { entityType?: BookmarkEntityType; limit: number; cursor?: string },
  ): Promise<PaginatedResult<BookmarkDto>> {
    const user = requireAuthenticatedUser(authUser);
    const cursor = query.cursor ? decodeCursor(query.cursor) : undefined;
    const rows = await this.bookmarkRepo.listBookmarks({
      userId: user.id,
      entityType: query.entityType,
      limit: query.limit,
      cursor,
    });
    const pageResult = buildPaginatedResult(rows, query.limit);
    return {
      data: pageResult.data.map(toBookmarkDto),
      page: pageResult.page,
    };
  }
}
