import { JobStatus, type Prisma, type PrismaClient } from "@prisma/client";
import type {
  CreateJobInput,
  JobListFilters,
  JobRecord,
  JobRepository,
  UpdateJobInput,
} from "./jobs.types";

const JOB_INCLUDE = {
  company: {
    select: {
      id: true,
      name: true,
      slug: true,
      logoKey: true,
      isVerified: true,
    },
  },
} as const;

type JobRow = Prisma.JobGetPayload<{ include: typeof JOB_INCLUDE }>;

function toJobRecord(row: JobRow): JobRecord {
  return {
    id: row.id,
    companyId: row.companyId,
    createdBy: row.createdBy,
    title: row.title,
    description: row.description,
    location: row.location,
    employmentType: row.employmentType,
    workplaceType: row.workplaceType,
    salaryMin: row.salaryMin !== null ? Number(row.salaryMin) : null,
    salaryMax: row.salaryMax !== null ? Number(row.salaryMax) : null,
    currency: row.currency,
    status: row.status,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    company: row.company,
  };
}

export class PrismaJobRepository implements JobRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findJobOwnerInfo(
    jobId: string,
  ): Promise<{ companyId: string; createdBy: string } | null> {
    return this.prisma.job.findUnique({
      where: { id: jobId },
      select: { companyId: true, createdBy: true },
    });
  }

  async createJob(createdBy: string, input: CreateJobInput): Promise<JobRecord> {
    const row = await this.prisma.job.create({
      data: {
        companyId: input.companyId,
        createdBy,
        title: input.title,
        description: input.description,
        location: input.location,
        employmentType: input.employmentType,
        workplaceType: input.workplaceType,
        salaryMin: input.salaryMin ?? null,
        salaryMax: input.salaryMax ?? null,
        currency: input.currency ?? null,
        status: JobStatus.DRAFT,
      },
      include: JOB_INCLUDE,
    });
    return toJobRecord(row);
  }

  async findById(jobId: string): Promise<JobRecord | null> {
    const row = await this.prisma.job.findUnique({
      where: { id: jobId },
      include: JOB_INCLUDE,
    });
    return row ? toJobRecord(row) : null;
  }

  async updateJob(jobId: string, input: UpdateJobInput): Promise<JobRecord> {
    const row = await this.prisma.job.update({
      where: { id: jobId },
      data: {
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.location !== undefined ? { location: input.location } : {}),
        ...(input.employmentType !== undefined
          ? { employmentType: input.employmentType }
          : {}),
        ...(input.workplaceType !== undefined
          ? { workplaceType: input.workplaceType }
          : {}),
        ...(input.salaryMin !== undefined ? { salaryMin: input.salaryMin } : {}),
        ...(input.salaryMax !== undefined ? { salaryMax: input.salaryMax } : {}),
        ...(input.currency !== undefined ? { currency: input.currency } : {}),
      },
      include: JOB_INCLUDE,
    });
    return toJobRecord(row);
  }

  async updateStatus(jobId: string, status: JobStatus): Promise<JobRecord> {
    const row = await this.prisma.job.update({
      where: { id: jobId },
      data: { status },
      include: JOB_INCLUDE,
    });
    return toJobRecord(row);
  }

  async listPublishedJobs(filters: JobListFilters): Promise<JobRecord[]> {
    const rows = await this.prisma.job.findMany({
      where: {
        status: JobStatus.PUBLISHED,
        ...(filters.companyId ? { companyId: filters.companyId } : {}),
        ...(filters.workplaceType ? { workplaceType: filters.workplaceType } : {}),
        ...(filters.employmentType ? { employmentType: filters.employmentType } : {}),
        ...(filters.location
          ? { location: { contains: filters.location, mode: "insensitive" } }
          : {}),
        ...(filters.postedAfter ? { createdAt: { gte: filters.postedAfter } } : {}),
        ...(filters.q
          ? {
              OR: [
                { title: { contains: filters.q, mode: "insensitive" } },
                { description: { contains: filters.q, mode: "insensitive" } },
              ],
            }
          : {}),
        ...(filters.cursor
          ? {
              AND: [
                {
                  OR: [
                    { createdAt: { lt: filters.cursor.createdAt } },
                    { createdAt: filters.cursor.createdAt, id: { lt: filters.cursor.id } },
                  ],
                },
              ],
            }
          : {}),
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: filters.limit + 1,
      include: JOB_INCLUDE,
    });

    return rows.map(toJobRecord);
  }

  async createReport(
    reporterId: string,
    jobId: string,
    reason: string,
  ): Promise<{ id: string }> {
    return this.prisma.report.create({
      data: {
        reporterId,
        targetType: "job",
        targetId: jobId,
        reason,
      },
      select: { id: true },
    });
  }
}
