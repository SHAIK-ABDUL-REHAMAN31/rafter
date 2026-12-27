import type { CompanyMembershipLookup } from "../../core/policies/authorization";

export interface CompanyRecord {
  id: string;
  name: string;
  slug: string;
  description: string;
  logoKey: string | null;
  websiteUrl: string | null;
  isVerified: boolean;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CompanyDto {
  id: string;
  name: string;
  slug: string;
  description: string;
  logoKey: string | null;
  websiteUrl: string | null;
  isVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCompanyInput {
  name: string;
  slug: string;
  description?: string;
  logoKey?: string | null;
  websiteUrl?: string | null;
}

export interface UpdateCompanyInput {
  name?: string;
  description?: string;
  logoKey?: string | null;
  websiteUrl?: string | null;
}

export interface CompanyRepository extends CompanyMembershipLookup {
  createCompany(ownerId: string, input: CreateCompanyInput): Promise<CompanyRecord>;
  findByIdentifier(companyIdOrSlug: string): Promise<CompanyRecord | null>;
  updateCompany(companyId: string, input: UpdateCompanyInput): Promise<CompanyRecord>;
  addMember(companyId: string, userId: string, role: string): Promise<void>;
  getMemberRole(companyId: string, userId: string): Promise<string | null>;
}
