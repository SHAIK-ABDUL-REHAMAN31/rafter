import {
  requireAuthenticatedUser,
  requireCompanyMember,
} from "../../core/policies/authorization";
import type { AuthenticatedUser } from "../../types/express";
import { Errors } from "../../utils/errors";
import type { ProfileRepository } from "../profiles/profiles.types";
import type {
  CompanyDto,
  CompanyRecord,
  CompanyRepository,
  CreateCompanyInput,
  UpdateCompanyInput,
} from "./companies.types";

function toCompanyDto(row: CompanyRecord): CompanyDto {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    logoKey: row.logoKey,
    websiteUrl: row.websiteUrl,
    isVerified: row.isVerified,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export class CompanyService {
  constructor(
    private readonly companyRepo: CompanyRepository,
    private readonly profileRepo: ProfileRepository,
  ) {}

  async createCompany(
    authUser: AuthenticatedUser | undefined,
    input: CreateCompanyInput,
  ): Promise<CompanyDto> {
    const user = requireAuthenticatedUser(authUser);
    await this.profileRepo.ensureProfile(user.id, user.email);
    if (input.logoKey && !input.logoKey.startsWith(`uploads/company_logo/${user.id}/`)) {
      throw Errors.forbidden("Company logo key does not belong to the authenticated user");
    }
    const created = await this.companyRepo.createCompany(user.id, input);
    return toCompanyDto(created);
  }

  async getCompany(identifier: string): Promise<CompanyDto> {
    const company = await this.companyRepo.findByIdentifier(identifier);
    if (!company) {
      throw Errors.notFound("Company not found");
    }
    return toCompanyDto(company);
  }

  async updateCompany(
    identifier: string,
    authUser: AuthenticatedUser | undefined,
    input: UpdateCompanyInput,
  ): Promise<CompanyDto> {
    const user = requireAuthenticatedUser(authUser);
    const company = await this.companyRepo.findByIdentifier(identifier);
    if (!company) {
      throw Errors.notFound("Company not found");
    }

    await requireCompanyMember(this.companyRepo, company.id, user);
    if (
      input.logoKey &&
      input.logoKey !== company.logoKey &&
      !input.logoKey.startsWith(`uploads/company_logo/${user.id}/`)
    ) {
      throw Errors.forbidden("Company logo key does not belong to the authenticated user");
    }
    const updated = await this.companyRepo.updateCompany(company.id, input);
    return toCompanyDto(updated);
  }

  async addMember(
    identifier: string,
    authUser: AuthenticatedUser | undefined,
    targetUserId: string,
    role: string,
  ): Promise<{ companyId: string; userId: string; role: string }> {
    const user = requireAuthenticatedUser(authUser);
    const company = await this.companyRepo.findByIdentifier(identifier);
    if (!company) {
      throw Errors.notFound("Company not found");
    }

    const callerRole = await this.companyRepo.getMemberRole(company.id, user.id);
    if (callerRole !== "ADMIN" && user.role !== "ADMIN") {
      throw Errors.forbidden("Only company admins can manage members");
    }

    const target = await this.profileRepo.findById(targetUserId);
    if (!target || !target.isActive) {
      throw Errors.notFound("Target user profile not found");
    }

    await this.companyRepo.addMember(company.id, targetUserId, role);
    return { companyId: company.id, userId: targetUserId, role };
  }
}
