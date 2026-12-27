import type { Job } from "../types/job.types";

export function isJobOpen(job: Pick<Job, "status">): boolean {
  return job.status === "published";
}
