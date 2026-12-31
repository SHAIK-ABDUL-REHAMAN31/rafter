import type { Request, Response } from "express";
import { getValidated } from "../../middleware/validate.middleware";
import type { paginationQuerySchema } from "../../utils/pagination";
import type {
  createPostSchema,
  postIdParamSchema,
  updatePostSchema,
  votePollSchema,
} from "./posts.schemas";
import type { PostService } from "./posts.service";

export class PostController {
  constructor(private readonly postService: PostService) {}

  createPost = async (req: Request, res: Response): Promise<void> => {
    const { body } = getValidated<typeof createPostSchema>(res);
    const created = await this.postService.createPost(req.authUser, body);
    res.status(201).json({ data: created });
  };

  getPost = async (req: Request, res: Response): Promise<void> => {
    const { params } = getValidated<never, never, typeof postIdParamSchema>(res);
    const post = await this.postService.getPostById(params.postId, req.authUser);
    res.status(200).json({ data: post });
  };

  updatePost = async (req: Request, res: Response): Promise<void> => {
    const { params, body } = getValidated<
      typeof updatePostSchema,
      never,
      typeof postIdParamSchema
    >(res);
    const updated = await this.postService.updatePost(params.postId, req.authUser, body);
    res.status(200).json({ data: updated });
  };

  deletePost = async (req: Request, res: Response): Promise<void> => {
    const { params } = getValidated<never, never, typeof postIdParamSchema>(res);
    await this.postService.deletePost(params.postId, req.authUser);
    res.status(204).send();
  };

  getFeed = async (req: Request, res: Response): Promise<void> => {
    const { query } = getValidated<never, typeof paginationQuerySchema>(res);
    const feed = await this.postService.getFeed(req.authUser, query);
    res.status(200).json(feed);
  };

  votePoll = async (req: Request, res: Response): Promise<void> => {
    const { params, body } = getValidated<
      typeof votePollSchema,
      never,
      typeof postIdParamSchema
    >(res);
    const poll = await this.postService.votePoll(
      params.postId,
      req.authUser,
      body.optionId,
    );
    res.status(200).json({ data: poll });
  };
}
