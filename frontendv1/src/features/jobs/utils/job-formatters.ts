import type { Job } from "../types/job.types";

export function formatJobTitle(job: Pick<Job, "title">): string {
  return job.title.trim();
}
