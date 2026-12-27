import type { Request, Response } from "express";
import { getValidated } from "../../middleware/validate.middleware";
import type {
  createJobSchema,
  jobIdParamSchema,
  listJobsQuerySchema,
  reportJobSchema,
  updateJobSchema,
} from "./jobs.schemas";
import type { JobService } from "./jobs.service";

export class JobController {
  constructor(private readonly service: JobService) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const { body } = getValidated<typeof createJobSchema>(res);
    const created = await this.service.createJob(req.authUser, body);
    res.status(201).json({ data: created });
  };

  list = async (req: Request, res: Response): Promise<void> => {
    const { query } = getValidated<never, typeof listJobsQuerySchema>(res);
    const result = await this.service.listJobs(query);
    res.status(200).json(result);
  };

  getOne = async (req: Request, res: Response): Promise<void> => {
    const { params } = getValidated<never, never, typeof jobIdParamSchema>(res);
    const job = await this.service.getJob(params.jobId, req.authUser);
    res.status(200).json({ data: job });
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const { params, body } = getValidated<
      typeof updateJobSchema,
      never,
      typeof jobIdParamSchema
    >(res);
    const updated = await this.service.updateJob(params.jobId, req.authUser, body);
    res.status(200).json({ data: updated });
  };

  publish = async (req: Request, res: Response): Promise<void> => {
    const { params } = getValidated<never, never, typeof jobIdParamSchema>(res);
    const updated = await this.service.publishJob(params.jobId, req.authUser);
    res.status(200).json({ data: updated });
  };

  close = async (req: Request, res: Response): Promise<void> => {
    const { params } = getValidated<never, never, typeof jobIdParamSchema>(res);
    const updated = await this.service.closeJob(params.jobId, req.authUser);
    res.status(200).json({ data: updated });
  };

  report = async (req: Request, res: Response): Promise<void> => {
    const { params, body } = getValidated<
      typeof reportJobSchema,
      never,
      typeof jobIdParamSchema
    >(res);
    const report = await this.service.reportJob(params.jobId, req.authUser, body.reason);
    res.status(201).json({ data: report });
  };
}
