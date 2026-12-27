import type { Request, Response } from "express";
import { getValidated } from "../../middleware/validate.middleware";
import type { paginationQuerySchema } from "../../utils/pagination";
import type {
  applicationIdParamSchema,
  applicationJobParamSchema,
  createApplicationSchema,
  updateApplicationStatusSchema,
} from "./applications.schemas";
import type { ApplicationService } from "./applications.service";

export class ApplicationController {
  constructor(private readonly service: ApplicationService) {}

  apply = async (req: Request, res: Response): Promise<void> => {
    const { params, body } = getValidated<
      typeof createApplicationSchema,
      never,
      typeof applicationJobParamSchema
    >(res);
    const created = await this.service.applyToJob(params.jobId, req.authUser, body);
    res.status(201).json({ data: created });
  };

  listMine = async (req: Request, res: Response): Promise<void> => {
    const { query } = getValidated<never, typeof paginationQuerySchema>(res);
    const result = await this.service.listMyApplications(req.authUser, query);
    res.status(200).json(result);
  };

  listForJob = async (req: Request, res: Response): Promise<void> => {
    const { params, query } = getValidated<
      never,
      typeof paginationQuerySchema,
      typeof applicationJobParamSchema
    >(res);
    const result = await this.service.listJobApplications(
      params.jobId,
      req.authUser,
      query,
    );
    res.status(200).json(result);
  };

  updateStatus = async (req: Request, res: Response): Promise<void> => {
    const { params, body } = getValidated<
      typeof updateApplicationStatusSchema,
      never,
      typeof applicationIdParamSchema
    >(res);
    const updated = await this.service.updateApplicationStatus(
      params.applicationId,
      req.authUser,
      body.status,
    );
    res.status(200).json({ data: updated });
  };

  getResumeUrl = async (req: Request, res: Response): Promise<void> => {
    const { params } = getValidated<never, never, typeof applicationIdParamSchema>(res);
    const signed = await this.service.getResumeDownloadUrl(
      params.applicationId,
      req.authUser,
    );
    res.status(200).json({ data: signed });
  };
}
