import { JobStatus, type EmploymentType, type WorkplaceType } from "@prisma/client";
import {
  requireAuthenticatedUser,
  requireCompanyMember,
  requireJobOwner,
} from "../../core/policies/authorization";
import type { AuthenticatedUser } from "../../types/express";
import { Errors } from "../../utils/errors";
import {
  buildPaginatedResult,
  decodeCursor,
  type PaginatedResult,
} from "../../utils/pagination";
import type { CompanyRepository } from "../companies/companies.types";
import type {
  CreateJobInput,
  JobDto,
  JobRecord,
  JobRepository,
  UpdateJobInput,
} from "./jobs.types";

function toJobDto(row: JobRecord): JobDto {
  return {
    id: row.id,
    companyId: row.companyId,
    company: row.company,
    title: row.title,
    description: row.description,
    location: row.location,
    employmentType: row.employmentType,
    workplaceType: row.workplaceType,
    salaryMin: row.salaryMin,
    salaryMax: row.salaryMax,
    currency: row.currency,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export class JobService {
  constructor(
    private readonly jobRepo: JobRepository,
    private readonly companyRepo: CompanyRepository,
  ) {}

  async createJob(
    authUser: AuthenticatedUser | undefined,
    input: CreateJobInput,
  ): Promise<JobDto> {
    const user = requireAuthenticatedUser(authUser);
    const company = await this.companyRepo.findByIdentifier(input.companyId);
    if (!company) {
      throw Errors.notFound("Company not found");
    }

    await requireCompanyMember(this.companyRepo, company.id, user);
    const created = await this.jobRepo.createJob(user.id, input);
    return toJobDto(created);
  }

  async getJob(jobId: string, viewer?: AuthenticatedUser): Promise<JobDto> {
    const job = await this.jobRepo.findById(jobId);
    if (!job) {
      throw Errors.notFound("Job not found");
    }

    if (job.status !== JobStatus.PUBLISHED) {
      if (!viewer) {
        throw Errors.forbidden("This job posting is not publicly available");
      }
      const isMember = await this.companyRepo.isCompanyMember(job.companyId, viewer.id);
      if (!isMember && job.createdBy !== viewer.id && viewer.role !== "ADMIN") {
        throw Errors.forbidden("This job posting is not publicly available");
      }
    }

    return toJobDto(job);
  }

  async updateJob(
    jobId: string,
    authUser: AuthenticatedUser | undefined,
    input: UpdateJobInput,
  ): Promise<JobDto> {
    const user = requireAuthenticatedUser(authUser);
    const existing = await this.jobRepo.findById(jobId);
    if (!existing) {
      throw Errors.notFound("Job not found");
    }

    await requireJobOwner(this.jobRepo, this.companyRepo, jobId, user);

    const nextMin =
      input.salaryMin !== undefined ? input.salaryMin : existing.salaryMin;
    const nextMax =
      input.salaryMax !== undefined ? input.salaryMax : existing.salaryMax;
    const nextCurrency =
      input.currency !== undefined ? input.currency : existing.currency;

    if (nextMin !== null && nextMax !== null && nextMax < nextMin) {
      throw Errors.validation("salaryMax must be greater than or equal to salaryMin", [
        { field: "body.salaryMax", message: "salaryMax must be >= salaryMin" },
      ]);
    }
    if ((nextMin !== null || nextMax !== null) && !nextCurrency) {
      throw Errors.validation("currency is required when salary bounds are set", [
        { field: "body.currency", message: "currency is required with salary" },
      ]);
    }

    const updated = await this.jobRepo.updateJob(jobId, input);
    return toJobDto(updated);
  }

  async publishJob(
    jobId: string,
    authUser: AuthenticatedUser | undefined,
  ): Promise<JobDto> {
    const user = requireAuthenticatedUser(authUser);
    const existing = await this.jobRepo.findById(jobId);
    if (!existing) {
      throw Errors.notFound("Job not found");
    }

    await requireJobOwner(this.jobRepo, this.companyRepo, jobId, user);
    if (existing.status === JobStatus.CLOSED) {
      throw Errors.conflict("Closed jobs cannot be re-published");
    }

    const updated = await this.jobRepo.updateStatus(jobId, JobStatus.PUBLISHED);
    return toJobDto(updated);
  }

  async closeJob(
    jobId: string,
    authUser: AuthenticatedUser | undefined,
  ): Promise<JobDto> {
    const user = requireAuthenticatedUser(authUser);
    const existing = await this.jobRepo.findById(jobId);
    if (!existing) {
      throw Errors.notFound("Job not found");
    }

    await requireJobOwner(this.jobRepo, this.companyRepo, jobId, user);
    const updated = await this.jobRepo.updateStatus(jobId, JobStatus.CLOSED);
    return toJobDto(updated);
  }

  async listJobs(query: {
    q?: string;
    location?: string;
    workplaceType?: WorkplaceType;
    employmentType?: EmploymentType;
    companyId?: string;
    postedAfter?: string;
    limit: number;
    cursor?: string;
  }): Promise<PaginatedResult<JobDto>> {
    const cursor = query.cursor ? decodeCursor(query.cursor) : undefined;
    const rows = await this.jobRepo.listPublishedJobs({
      q: query.q,
      location: query.location,
      workplaceType: query.workplaceType,
      employmentType: query.employmentType,
      companyId: query.companyId,
      postedAfter: query.postedAfter ? new Date(query.postedAfter) : undefined,
      limit: query.limit,
      cursor,
    });

    const pageResult = buildPaginatedResult(rows, query.limit);
    return {
      data: pageResult.data.map(toJobDto),
      page: pageResult.page,
    };
  }

  async reportJob(
    jobId: string,
    authUser: AuthenticatedUser | undefined,
    reason: string,
  ): Promise<{ id: string }> {
    const user = requireAuthenticatedUser(authUser);
    const existing = await this.jobRepo.findById(jobId);
    if (!existing) {
      throw Errors.notFound("Job not found");
    }
    return this.jobRepo.createReport(user.id, jobId, reason);
  }
}
