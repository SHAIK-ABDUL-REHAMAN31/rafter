export type JobStatus = "draft" | "published" | "closed";

export interface Job {
  id: string;
  title: string;
  companyId: string;
  status: JobStatus;
  createdAt: string;
}
