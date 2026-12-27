import { ApplicationStatus, Prisma, type PrismaClient } from "@prisma/client";
import { Errors } from "../../utils/errors";
import type {
  ApplicationRepository,
  CreateApplicationInput,
  JobApplicationRecord,
} from "./applications.types";

const APPLICATION_INCLUDE = {
  applicant: {
    select: {
      id: true,
      username: true,
      displayName: true,
      headline: true,
      avatarKey: true,
    },
  },
  job: {
    select: {
      id: true,
      title: true,
      companyId: true,
      company: {
        select: {
          name: true,
        },
      },
    },
  },
} as const;

type ApplicationRow = Prisma.JobApplicationGetPayload<{
  include: typeof APPLICATION_INCLUDE;
}>;

function toRecord(row: ApplicationRow): JobApplicationRecord {
  return {
    id: row.id,
    jobId: row.jobId,
    applicantId: row.applicantId,
    resumeKey: row.resumeKey,
    coverLetter: row.coverLetter,
    status: row.status,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    applicant: row.applicant,
    job: {
      id: row.job.id,
      title: row.job.title,
      companyId: row.job.companyId,
      companyName: row.job.company.name,
    },
  };
}

export class PrismaApplicationRepository implements ApplicationRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async createApplication(
    jobId: string,
    applicantId: string,
    input: CreateApplicationInput,
  ): Promise<JobApplicationRecord> {
    try {
      const row = await this.prisma.jobApplication.create({
        data: {
          jobId,
          applicantId,
          resumeKey: input.resumeKey ?? null,
          coverLetter: input.coverLetter ?? null,
          status: ApplicationStatus.SUBMITTED,
        },
        include: APPLICATION_INCLUDE,
      });
      return toRecord(row);
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        throw Errors.conflict("You have already applied to this job");
      }
      throw err;
    }
  }

  async findById(applicationId: string): Promise<JobApplicationRecord | null> {
    const row = await this.prisma.jobApplication.findUnique({
      where: { id: applicationId },
      include: APPLICATION_INCLUDE,
    });
    return row ? toRecord(row) : null;
  }

  async listByApplicant(options: {
    applicantId: string;
    limit: number;
    cursor?: { createdAt: Date; id: string };
  }): Promise<JobApplicationRecord[]> {
    const rows = await this.prisma.jobApplication.findMany({
      where: {
        applicantId: options.applicantId,
        ...(options.cursor
          ? {
              OR: [
                { createdAt: { lt: options.cursor.createdAt } },
                { createdAt: options.cursor.createdAt, id: { lt: options.cursor.id } },
              ],
            }
          : {}),
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: options.limit + 1,
      include: APPLICATION_INCLUDE,
    });

    return rows.map(toRecord);
  }

  async listByJob(options: {
    jobId: string;
    limit: number;
    cursor?: { createdAt: Date; id: string };
  }): Promise<JobApplicationRecord[]> {
    const rows = await this.prisma.jobApplication.findMany({
      where: {
        jobId: options.jobId,
        ...(options.cursor
          ? {
              OR: [
                { createdAt: { lt: options.cursor.createdAt } },
                { createdAt: options.cursor.createdAt, id: { lt: options.cursor.id } },
              ],
            }
          : {}),
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: options.limit + 1,
      include: APPLICATION_INCLUDE,
    });

    return rows.map(toRecord);
  }

  async updateStatus(
    applicationId: string,
    status: ApplicationStatus,
  ): Promise<JobApplicationRecord> {
    const row = await this.prisma.jobApplication.update({
      where: { id: applicationId },
      data: { status },
      include: APPLICATION_INCLUDE,
    });
    return toRecord(row);
  }
}
