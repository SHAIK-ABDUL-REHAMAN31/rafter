import type { Request, Response } from "express";
import { getValidated } from "../../middleware/validate.middleware";
import type { paginationQuerySchema } from "../../utils/pagination";
import type {
  commentIdParamSchema,
  commentPostParamSchema,
  createCommentSchema,
  updateCommentSchema,
} from "./comments.schemas";
import type { CommentService } from "./comments.service";

export class CommentController {
  constructor(private readonly commentService: CommentService) {}

  createComment = async (req: Request, res: Response): Promise<void> => {
    const { params, body } = getValidated<
      typeof createCommentSchema,
      never,
      typeof commentPostParamSchema
    >(res);
    const created = await this.commentService.createComment(
      params.postId,
      req.authUser,
      body,
    );
    res.status(201).json({ data: created });
  };

  listComments = async (req: Request, res: Response): Promise<void> => {
    const { params, query } = getValidated<
      never,
      typeof paginationQuerySchema,
      typeof commentPostParamSchema
    >(res);
    const result = await this.commentService.listComments(
      params.postId,
      req.authUser,
      query,
    );
    res.status(200).json(result);
  };

  updateComment = async (req: Request, res: Response): Promise<void> => {
    const { params, body } = getValidated<
      typeof updateCommentSchema,
      never,
      typeof commentIdParamSchema
    >(res);
    const updated = await this.commentService.updateComment(
      params.commentId,
      req.authUser,
      body.body,
    );
    res.status(200).json({ data: updated });
  };

  deleteComment = async (req: Request, res: Response): Promise<void> => {
    const { params } = getValidated<never, never, typeof commentIdParamSchema>(res);
    await this.commentService.deleteComment(params.commentId, req.authUser);
    res.status(204).send();
  };
}
