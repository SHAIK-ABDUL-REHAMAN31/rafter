import type { Request, Response } from "express";
import { getValidated } from "../../middleware/validate.middleware";
import type {
  addCompanyMemberSchema,
  companyIdParamSchema,
  createCompanySchema,
  updateCompanySchema,
} from "./companies.schemas";
import type { CompanyService } from "./companies.service";

export class CompanyController {
  constructor(private readonly service: CompanyService) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const { body } = getValidated<typeof createCompanySchema>(res);
    const created = await this.service.createCompany(req.authUser, body);
    res.status(201).json({ data: created });
  };

  getOne = async (req: Request, res: Response): Promise<void> => {
    const { params } = getValidated<never, never, typeof companyIdParamSchema>(res);
    const company = await this.service.getCompany(params.companyId);
    res.status(200).json({ data: company });
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const { params, body } = getValidated<
      typeof updateCompanySchema,
      never,
      typeof companyIdParamSchema
    >(res);
    const updated = await this.service.updateCompany(params.companyId, req.authUser, body);
    res.status(200).json({ data: updated });
  };

  addMember = async (req: Request, res: Response): Promise<void> => {
    const { params, body } = getValidated<
      typeof addCompanyMemberSchema,
      never,
      typeof companyIdParamSchema
    >(res);
    const member = await this.service.addMember(
      params.companyId,
      req.authUser,
      body.userId,
      body.role,
    );
    res.status(200).json({ data: member });
  };
}
