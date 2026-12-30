import { z } from "zod";

export const searchQuerySchema = z
  .object({
    q: z.string().trim().min(1, "Search query is required").max(100),
    type: z
      .enum(["all", "people", "posts", "jobs", "events", "courses", "communities", "projects"])
      .default("all"),
    limit: z.coerce.number().int().min(1).max(30).default(10),
  })
  .strict();
