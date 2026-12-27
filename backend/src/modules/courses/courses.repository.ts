import { CourseStatus, type PrismaClient } from "@prisma/client";
import type {
  CourseRecord,
  CourseRepository,
  CreateCourseInput,
  UpdateCourseInput,
} from "./courses.types";

const COURSE_INCLUDE = {
  creator: {
    select: {
      id: true,
      username: true,
      displayName: true,
      avatarKey: true,
    },
  },
} as const;

export class PrismaCourseRepository implements CourseRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async createCourse(creatorId: string, input: CreateCourseInput): Promise<CourseRecord> {
    return this.prisma.course.create({
      data: {
        creatorId,
        title: input.title,
        description: input.description,
        category: input.category ?? "general",
        level: input.level ?? "beginner",
        status: CourseStatus.DRAFT,
      },
      include: COURSE_INCLUDE,
    });
  }

  async findById(courseId: string): Promise<CourseRecord | null> {
    return this.prisma.course.findUnique({
      where: { id: courseId },
      include: COURSE_INCLUDE,
    });
  }

  async listPublished(options: {
    q?: string;
    category?: string;
    level?: string;
    limit: number;
    cursor?: { createdAt: Date; id: string };
  }): Promise<CourseRecord[]> {
    return this.prisma.course.findMany({
      where: {
        status: CourseStatus.PUBLISHED,
        ...(options.category
          ? { category: { equals: options.category, mode: "insensitive" } }
          : {}),
        ...(options.level ? { level: options.level } : {}),
        ...(options.q
          ? {
              OR: [
                { title: { contains: options.q, mode: "insensitive" } },
                { description: { contains: options.q, mode: "insensitive" } },
              ],
            }
          : {}),
        ...(options.cursor
          ? {
              AND: [
                {
                  OR: [
                    { createdAt: { lt: options.cursor.createdAt } },
                    { createdAt: options.cursor.createdAt, id: { lt: options.cursor.id } },
                  ],
                },
              ],
            }
          : {}),
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: options.limit + 1,
      include: COURSE_INCLUDE,
    });
  }

  async updateCourse(courseId: string, input: UpdateCourseInput): Promise<CourseRecord> {
    return this.prisma.course.update({
      where: { id: courseId },
      data: {
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.category !== undefined ? { category: input.category } : {}),
        ...(input.level !== undefined ? { level: input.level } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
      },
      include: COURSE_INCLUDE,
    });
  }
}
