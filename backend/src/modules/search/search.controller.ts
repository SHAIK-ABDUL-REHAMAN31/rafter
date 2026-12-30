import type { Request, Response } from "express";
import { getValidated } from "../../middleware/validate.middleware";
import type { searchQuerySchema } from "./search.schemas";
import type { SearchService } from "./search.service";

export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  search = async (req: Request, res: Response): Promise<void> => {
    const { query } = getValidated<never, typeof searchQuerySchema>(res);
    const result = await this.searchService.search(req.authUser, query);
    res.status(200).json({ data: result });
  };
}
