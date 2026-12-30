import type { BookmarkEntityType, PrismaClient } from "@prisma/client";
import type {
  BookmarkRecord,
  BookmarkRepository,
  ListBookmarksOptions,
} from "./bookmarks.types";

export class PrismaBookmarkRepository implements BookmarkRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async upsertBookmark(
    userId: string,
    entityType: BookmarkEntityType,
    entityId: string,
  ): Promise<BookmarkRecord> {
    return this.prisma.bookmark.upsert({
      where: {
        userId_entityType_entityId: {
          userId,
          entityType,
          entityId,
        },
      },
      create: { userId, entityType, entityId },
      update: {},
    });
  }

  async removeBookmark(
    userId: string,
    entityType: BookmarkEntityType,
    entityId: string,
  ): Promise<boolean> {
    const result = await this.prisma.bookmark.deleteMany({
      where: { userId, entityType, entityId },
    });
    return result.count > 0;
  }

  async listBookmarks(options: ListBookmarksOptions): Promise<BookmarkRecord[]> {
    const { userId, entityType, limit, cursor } = options;
    return this.prisma.bookmark.findMany({
      where: {
        userId,
        ...(entityType ? { entityType } : {}),
        ...(cursor
          ? {
              OR: [
                { createdAt: { lt: cursor.createdAt } },
                { createdAt: cursor.createdAt, id: { lt: cursor.id } },
              ],
            }
          : {}),
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: limit + 1,
    });
  }
}
