import type { BookmarkEntityType } from "@prisma/client";

export interface BookmarkRecord {
  id: string;
  userId: string;
  entityType: BookmarkEntityType;
  entityId: string;
  createdAt: Date;
}

export interface BookmarkDto {
  id: string;
  entityType: BookmarkEntityType;
  entityId: string;
  createdAt: string;
}

export interface ListBookmarksOptions {
  userId: string;
  entityType?: BookmarkEntityType;
  limit: number;
  cursor?: { createdAt: Date; id: string };
}

export interface BookmarkRepository {
  upsertBookmark(
    userId: string,
    entityType: BookmarkEntityType,
    entityId: string,
  ): Promise<BookmarkRecord>;
  removeBookmark(
    userId: string,
    entityType: BookmarkEntityType,
    entityId: string,
  ): Promise<boolean>;
  listBookmarks(options: ListBookmarksOptions): Promise<BookmarkRecord[]>;
}
