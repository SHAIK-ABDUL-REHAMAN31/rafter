import type { Request, Response } from "express";
import { getValidated } from "../../middleware/validate.middleware";
import type {
  reactionPostParamSchema,
  upsertReactionSchema,
} from "./reactions.schemas";
import type { ReactionService } from "./reactions.service";

export class ReactionController {
  constructor(private readonly reactionService: ReactionService) {}

  putReaction = async (req: Request, res: Response): Promise<void> => {
    const { params, body } = getValidated<
      typeof upsertReactionSchema,
      never,
      typeof reactionPostParamSchema
    >(res);
    const summary = await this.reactionService.setReaction(
      params.postId,
      req.authUser,
      body.reactionType,
    );
    res.status(200).json({ data: summary });
  };

  deleteReaction = async (req: Request, res: Response): Promise<void> => {
    const { params } = getValidated<never, never, typeof reactionPostParamSchema>(res);
    const summary = await this.reactionService.removeReaction(
      params.postId,
      req.authUser,
    );
    res.status(200).json({ data: summary });
  };

  getReactions = async (req: Request, res: Response): Promise<void> => {
    const { params } = getValidated<never, never, typeof reactionPostParamSchema>(res);
    const summary = await this.reactionService.getReactions(params.postId, req.authUser);
    res.status(200).json({ data: summary });
  };
}
