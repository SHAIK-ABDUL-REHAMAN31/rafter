import type { Request, Response } from "express";
import { getValidated } from "../../middleware/validate.middleware";
import type { PostService } from "../posts/posts.service";
import type {
  checkUsernameQuerySchema,
  profileIdentifierParamSchema,
  suggestionsQuerySchema,
  updateProfileSchema,
  updateSettingsSchema,
} from "./profiles.schemas";
import type { ProfileService } from "./profiles.service";
import type { paginationQuerySchema } from "../../utils/pagination";

export class ProfileController {
  constructor(
    private readonly profileService: ProfileService,
    private readonly postService: PostService,
  ) {}

  getMe = async (req: Request, res: Response): Promise<void> => {
    const profile = await this.profileService.getMe(req.authUser);
    res.status(200).json({ data: profile });
  };

  updateMe = async (req: Request, res: Response): Promise<void> => {
    const { body } = getValidated<typeof updateProfileSchema>(res);
    const updated = await this.profileService.updateMe(req.authUser, body);
    res.status(200).json({ data: updated });
  };

  updateMySettings = async (req: Request, res: Response): Promise<void> => {
    const { body } = getValidated<typeof updateSettingsSchema>(res);
    const settings = await this.profileService.updateMySettings(req.authUser, body);
    res.status(200).json({ data: settings });
  };

  checkUsername = async (req: Request, res: Response): Promise<void> => {
    const { query } = getValidated<never, typeof checkUsernameQuerySchema>(res);
    const result = await this.profileService.checkUsernameAvailability(
      query.username,
      req.authUser,
    );
    res.status(200).json({ data: result });
  };

  getSuggestions = async (req: Request, res: Response): Promise<void> => {
    const { query } = getValidated<never, typeof suggestionsQuerySchema>(res);
    const suggestions = await this.profileService.listSuggestions(
      req.authUser,
      query.limit,
    );
    res.status(200).json({ data: suggestions });
  };

  getPublicProfile = async (req: Request, res: Response): Promise<void> => {
    const { params } = getValidated<never, never, typeof profileIdentifierParamSchema>(res);
    const profile = await this.profileService.getPublicProfile(
      params.username,
      req.authUser,
    );
    res.status(200).json({ data: profile });
  };

  getProfilePosts = async (req: Request, res: Response): Promise<void> => {
    const { params, query } = getValidated<
      never,
      typeof paginationQuerySchema,
      typeof profileIdentifierParamSchema
    >(res);
    const result = await this.postService.listProfilePosts(
      params.username,
      req.authUser,
      query,
    );
    res.status(200).json(result);
  };
}
