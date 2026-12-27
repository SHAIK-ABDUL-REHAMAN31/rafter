import type { EmploymentType, JobStatus, WorkplaceType } from "@prisma/client";
import type { JobOwnershipLookup } from "../../core/policies/authorization";

export interface JobCompanySummary {
  id: string;
  name: string;
  slug: string;
  logoKey: string | null;
  isVerified: boolean;
}

export interface JobRecord {
  id: string;
  companyId: string;
  createdBy: string;
  title: string;
  description: string;
  location: string;
  employmentType: EmploymentType;
  workplaceType: WorkplaceType;
  salaryMin: number | null;
  salaryMax: number | null;
  currency: string | null;
  status: JobStatus;
  createdAt: Date;
  updatedAt: Date;
  company: JobCompanySummary;
}

export interface JobDto {
  id: string;
  companyId: string;
  company: JobCompanySummary;
  title: string;
  description: string;
  location: string;
  employmentType: EmploymentType;
  workplaceType: WorkplaceType;
  salaryMin: number | null;
  salaryMax: number | null;
  currency: string | null;
  status: JobStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CreateJobInput {
  companyId: string;
  title: string;
  description: string;
  location: string;
  employmentType: EmploymentType;
  workplaceType: WorkplaceType;
  salaryMin?: number | null;
  salaryMax?: number | null;
  currency?: string | null;
}

export interface UpdateJobInput {
  title?: string;
  description?: string;
  location?: string;
  employmentType?: EmploymentType;
  workplaceType?: WorkplaceType;
  salaryMin?: number | null;
  salaryMax?: number | null;
  currency?: string | null;
}

export interface JobListFilters {
  q?: string;
  location?: string;
  workplaceType?: WorkplaceType;
  employmentType?: EmploymentType;
  companyId?: string;
  postedAfter?: Date;
  limit: number;
  cursor?: { createdAt: Date; id: string };
}

export interface JobRepository extends JobOwnershipLookup {
  createJob(createdBy: string, input: CreateJobInput): Promise<JobRecord>;
  findById(jobId: string): Promise<JobRecord | null>;
  updateJob(jobId: string, input: UpdateJobInput): Promise<JobRecord>;
  updateStatus(jobId: string, status: JobStatus): Promise<JobRecord>;
  listPublishedJobs(filters: JobListFilters): Promise<JobRecord[]>;
  createReport(reporterId: string, jobId: string, reason: string): Promise<{ id: string }>;
}
