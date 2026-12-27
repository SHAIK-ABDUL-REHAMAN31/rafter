import type { Request, Response } from "express";
import { getValidated } from "../../middleware/validate.middleware";
import type {
  blockUserParamSchema,
  createReportSchema,
  listAuditEventsQuerySchema,
  listReportsQuerySchema,
  reportIdParamSchema,
  updateReportStatusSchema,
} from "./moderation.schemas";
import type { ModerationService } from "./moderation.service";

export class ModerationController {
  constructor(private readonly service: ModerationService) {}

  blockUser = async (req: Request, res: Response): Promise<void> => {
    const { params } = getValidated<never, never, typeof blockUserParamSchema>(res);
    const result = await this.service.blockUser(req.authUser, params.userId);
    res.status(201).json({ data: result });
  };

  unblockUser = async (req: Request, res: Response): Promise<void> => {
    const { params } = getValidated<never, never, typeof blockUserParamSchema>(res);
    await this.service.unblockUser(req.authUser, params.userId);
    res.status(204).send();
  };

  listBlocks = async (req: Request, res: Response): Promise<void> => {
    const blocks = await this.service.listBlocks(req.authUser);
    res.status(200).json({ data: blocks });
  };

  createReport = async (req: Request, res: Response): Promise<void> => {
    const { body } = getValidated<typeof createReportSchema>(res);
    const report = await this.service.createReport(req.authUser, body);
    res.status(201).json({ data: report });
  };

  listReports = async (req: Request, res: Response): Promise<void> => {
    const { query } = getValidated<never, typeof listReportsQuerySchema>(res);
    const result = await this.service.listReports(req.authUser, query);
    res.status(200).json(result);
  };

  updateReportStatus = async (req: Request, res: Response): Promise<void> => {
    const { params, body } = getValidated<
      typeof updateReportStatusSchema,
      never,
      typeof reportIdParamSchema
    >(res);
    const updated = await this.service.updateReportStatus(
      params.reportId,
      req.authUser,
      body.status,
    );
    res.status(200).json({ data: updated });
  };

  listAuditEvents = async (req: Request, res: Response): Promise<void> => {
    const { query } = getValidated<never, typeof listAuditEventsQuerySchema>(res);
    const result = await this.service.listAuditEvents(req.authUser, query);
    res.status(200).json(result);
  };

  deactivateMyAccount = async (req: Request, res: Response): Promise<void> => {
    const result = await this.service.deactivateMyAccount(req.authUser);
    res.status(200).json({ data: result });
  };
}
