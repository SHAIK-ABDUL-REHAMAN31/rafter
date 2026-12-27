export type ApplicationStatus = "submitted" | "reviewing" | "accepted" | "rejected";

export interface JobApplication {
  id: string;
  jobId: string;
  applicantId: string;
  status: ApplicationStatus;
  submittedAt: string;
}
