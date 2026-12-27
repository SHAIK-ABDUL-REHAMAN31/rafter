import { CourseStatus } from "@prisma/client";
import { z } from "zod";
import { paginationQuerySchema } from "../../utils/pagination";
import { safePlainText } from "../../utils/sanitize";

export const createCourseSchema = z
  .object({
    title: safePlainText(3, 140, "title"),
    description: safePlainText(10, 4000, "description"),
    category: safePlainText(2, 60, "category").optional(),
    level: z.enum(["beginner", "intermediate", "advanced"]).optional(),
  })
  .strict();

export const updateCourseSchema = z
  .object({
    title: safePlainText(3, 140, "title").optional(),
    description: safePlainText(10, 4000, "description").optional(),
    category: safePlainText(2, 60, "category").optional(),
    level: z.enum(["beginner", "intermediate", "advanced"]).optional(),
    status: z.nativeEnum(CourseStatus).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one course field must be provided",
  });

export const listCoursesQuerySchema = paginationQuerySchema
  .extend({
    q: z.string().trim().min(1).max(100).optional(),
    category: z.string().trim().min(1).max(60).optional(),
    level: z.enum(["beginner", "intermediate", "advanced"]).optional(),
  })
  .strict();

export const courseIdParamSchema = z
  .object({
    courseId: z.string().uuid("courseId must be a valid UUID"),
  })
  .strict();
