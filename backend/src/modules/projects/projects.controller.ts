import type { Request, Response } from "express";
import { getValidated } from "../../middleware/validate.middleware";
import type {
  createProjectSchema,
  listProjectsQuerySchema,
  projectIdentifierParamSchema,
  projectMemberParamSchema,
  updateProjectMemberSchema,
  updateProjectSchema,
} from "./projects.schemas";
import type { ProjectService } from "./projects.service";

export class ProjectController {
  constructor(private readonly projectService: ProjectService) {}

  list = async (req: Request, res: Response): Promise<void> => {
    const { query } = getValidated<never, typeof listProjectsQuerySchema>(res);
    const result = await this.projectService.listProjects(req.authUser, query);
    res.status(200).json(result);
  };

  create = async (req: Request, res: Response): Promise<void> => {
    const { body } = getValidated<typeof createProjectSchema>(res);
    const created = await this.projectService.createProject(req.authUser, body);
    res.status(201).json({ data: created });
  };

  getOne = async (req: Request, res: Response): Promise<void> => {
    const { params } = getValidated<never, never, typeof projectIdentifierParamSchema>(res);
    const project = await this.projectService.getProject(params.idOrSlug, req.authUser);
    res.status(200).json({ data: project });
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const { params, body } = getValidated<
      typeof updateProjectSchema,
      never,
      typeof projectIdentifierParamSchema
    >(res);
    const updated = await this.projectService.updateProject(
      params.idOrSlug,
      req.authUser,
      body,
    );
    res.status(200).json({ data: updated });
  };

  requestJoin = async (req: Request, res: Response): Promise<void> => {
    const { params } = getValidated<never, never, typeof projectIdentifierParamSchema>(res);
    const project = await this.projectService.requestJoin(params.idOrSlug, req.authUser);
    res.status(200).json({ data: project });
  };

  respondMember = async (req: Request, res: Response): Promise<void> => {
    const { params, body } = getValidated<
      typeof updateProjectMemberSchema,
      never,
      typeof projectMemberParamSchema
    >(res);
    const project = await this.projectService.respondToJoinRequest(
      params.idOrSlug,
      params.userId,
      body.action,
      req.authUser,
    );
    res.status(200).json({ data: project });
  };
}
