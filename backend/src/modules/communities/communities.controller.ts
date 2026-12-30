import type { Request, Response } from "express";
import { getValidated } from "../../middleware/validate.middleware";
import type { paginationQuerySchema } from "../../utils/pagination";
import type { PostService } from "../posts/posts.service";
import type {
  communityIdentifierParamSchema,
  createCommunitySchema,
  listCommunitiesQuerySchema,
  updateCommunitySchema,
} from "./communities.schemas";
import type { CommunityService } from "./communities.service";

export class CommunityController {
  constructor(
    private readonly communityService: CommunityService,
    private readonly postService?: PostService,
  ) {}

  listPosts = async (req: Request, res: Response): Promise<void> => {
    const { params, query } = getValidated<
      never,
      typeof paginationQuerySchema,
      typeof communityIdentifierParamSchema
    >(res);
    const community = await this.communityService.getCommunity(
      params.idOrSlug,
      req.authUser,
    );
    if (!this.postService) {
      res.status(200).json({ data: [], page: { nextCursor: null, hasMore: false } });
      return;
    }
    const result = await this.postService.listCommunityPosts(
      community.id,
      req.authUser,
      query,
    );
    res.status(200).json(result);
  };

  list = async (req: Request, res: Response): Promise<void> => {
    const { query } = getValidated<never, typeof listCommunitiesQuerySchema>(res);
    const result = await this.communityService.listCommunities(req.authUser, query);
    res.status(200).json(result);
  };

  create = async (req: Request, res: Response): Promise<void> => {
    const { body } = getValidated<typeof createCommunitySchema>(res);
    const created = await this.communityService.createCommunity(req.authUser, body);
    res.status(201).json({ data: created });
  };

  getOne = async (req: Request, res: Response): Promise<void> => {
    const { params } = getValidated<never, never, typeof communityIdentifierParamSchema>(res);
    const community = await this.communityService.getCommunity(
      params.idOrSlug,
      req.authUser,
    );
    res.status(200).json({ data: community });
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const { params, body } = getValidated<
      typeof updateCommunitySchema,
      never,
      typeof communityIdentifierParamSchema
    >(res);
    const updated = await this.communityService.updateCommunity(
      params.idOrSlug,
      req.authUser,
      body,
    );
    res.status(200).json({ data: updated });
  };

  join = async (req: Request, res: Response): Promise<void> => {
    const { params } = getValidated<never, never, typeof communityIdentifierParamSchema>(res);
    const community = await this.communityService.joinCommunity(
      params.idOrSlug,
      req.authUser,
    );
    res.status(200).json({ data: community });
  };

  leave = async (req: Request, res: Response): Promise<void> => {
    const { params } = getValidated<never, never, typeof communityIdentifierParamSchema>(res);
    const community = await this.communityService.leaveCommunity(
      params.idOrSlug,
      req.authUser,
    );
    res.status(200).json({ data: community });
  };
}
