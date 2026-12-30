import type { Request, Response } from "express";
import { getValidated } from "../../middleware/validate.middleware";
import type {
  bookmarkParamsSchema,
  listBookmarksQuerySchema,
  upsertBookmarkSchema,
} from "./bookmarks.schemas";
import type { BookmarkService } from "./bookmarks.service";

export class BookmarkController {
  constructor(private readonly bookmarkService: BookmarkService) {}

  list = async (req: Request, res: Response): Promise<void> => {
    const { query } = getValidated<never, typeof listBookmarksQuerySchema>(res);
    const result = await this.bookmarkService.listBookmarks(req.authUser, query);
    res.status(200).json(result);
  };

  save = async (req: Request, res: Response): Promise<void> => {
    const { body } = getValidated<typeof upsertBookmarkSchema>(res);
    const bookmark = await this.bookmarkService.saveBookmark(
      req.authUser,
      body.entityType,
      body.entityId,
    );
    res.status(200).json({ data: bookmark });
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    const { params } = getValidated<never, never, typeof bookmarkParamsSchema>(res);
    await this.bookmarkService.removeBookmark(
      req.authUser,
      params.entityType,
      params.entityId,
    );
    res.status(204).send();
  };
}
