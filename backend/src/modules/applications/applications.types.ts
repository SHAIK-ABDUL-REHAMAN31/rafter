import type { ApplicationStatus } from "@prisma/client";

export interface ApplicationApplicantSummary {
  id: string;
  username: string;
  displayName: string;
  headline: string;
  avatarKey: string | null;
}

export interface ApplicationJobSummary {
  id: string;
  title: string;
  companyId: string;
  companyName: string;
}

export interface JobApplicationRecord {
  id: string;
  jobId: string;
  applicantId: string;
  resumeKey: string | null;
  coverLetter: string | null;
  status: ApplicationStatus;
  createdAt: Date;
  updatedAt: Date;
  applicant: ApplicationApplicantSummary;
  job: ApplicationJobSummary;
}

export interface JobApplicationDto {
  id: string;
  jobId: string;
  applicantId: string;
  applicant: ApplicationApplicantSummary;
  job: ApplicationJobSummary;
  resumeKey: string | null;
  coverLetter: string | null;
  status: ApplicationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CreateApplicationInput {
  resumeKey?: string | null;
  coverLetter?: string | null;
}

export interface ApplicationRepository {
  createApplication(
    jobId: string,
    applicantId: string,
    input: CreateApplicationInput,
  ): Promise<JobApplicationRecord>;
  findById(applicationId: string): Promise<JobApplicationRecord | null>;
  listByApplicant(options: {
    applicantId: string;
    limit: number;
    cursor?: { createdAt: Date; id: string };
  }): Promise<JobApplicationRecord[]>;
  listByJob(options: {
    jobId: string;
    limit: number;
    cursor?: { createdAt: Date; id: string };
  }): Promise<JobApplicationRecord[]>;
  updateStatus(
    applicationId: string,
    status: ApplicationStatus,
  ): Promise<JobApplicationRecord>;
}
