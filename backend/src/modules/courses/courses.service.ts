import { CourseStatus } from "@prisma/client";
import {
  requireAuthenticatedUser,
  requireResourceOwner,
} from "../../core/policies/authorization";
import type { AuthenticatedUser } from "../../types/express";
import { Errors } from "../../utils/errors";
import {
  buildPaginatedResult,
  decodeCursor,
  type PaginatedResult,
} from "../../utils/pagination";
import type { ProfileRepository } from "../profiles/profiles.types";
import type {
  CourseDto,
  CourseRecord,
  CourseRepository,
  CreateCourseInput,
  UpdateCourseInput,
} from "./courses.types";

function toDto(row: CourseRecord): CourseDto {
  return {
    id: row.id,
    creatorId: row.creatorId,
    creator: row.creator,
    title: row.title,
    description: row.description,
    category: row.category,
    level: row.level,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export class CourseService {
  constructor(
    private readonly courseRepo: CourseRepository,
    private readonly profileRepo: ProfileRepository,
  ) {}

  async createCourse(
    authUser: AuthenticatedUser | undefined,
    input: CreateCourseInput,
  ): Promise<CourseDto> {
    const user = requireAuthenticatedUser(authUser);
    await this.profileRepo.ensureProfile(user.id, user.email);
    const created = await this.courseRepo.createCourse(user.id, input);
    return toDto(created);
  }

  async listCourses(query: {
    q?: string;
    category?: string;
    level?: string;
    limit: number;
    cursor?: string;
  }): Promise<PaginatedResult<CourseDto>> {
    const cursor = query.cursor ? decodeCursor(query.cursor) : undefined;
    const rows = await this.courseRepo.listPublished({
      q: query.q,
      category: query.category,
      level: query.level,
      limit: query.limit,
      cursor,
    });
    const pageResult = buildPaginatedResult(rows, query.limit);
    return {
      data: pageResult.data.map(toDto),
      page: pageResult.page,
    };
  }

  async getCourse(courseId: string, viewer?: AuthenticatedUser): Promise<CourseDto> {
    const course = await this.courseRepo.findById(courseId);
    if (!course) {
      throw Errors.notFound("Course not found");
    }
    if (
      course.status !== CourseStatus.PUBLISHED &&
      course.creatorId !== viewer?.id &&
      viewer?.role !== "ADMIN"
    ) {
      throw Errors.forbidden("This course is not publicly available");
    }
    return toDto(course);
  }

  async updateCourse(
    courseId: string,
    authUser: AuthenticatedUser | undefined,
    input: UpdateCourseInput,
  ): Promise<CourseDto> {
    const user = requireAuthenticatedUser(authUser);
    const existing = await this.courseRepo.findById(courseId);
    if (!existing) {
      throw Errors.notFound("Course not found");
    }
    requireResourceOwner(user, existing.creatorId, true);
    const updated = await this.courseRepo.updateCourse(courseId, input);
    return toDto(updated);
  }

  async publishCourse(
    courseId: string,
    authUser: AuthenticatedUser | undefined,
  ): Promise<CourseDto> {
    const user = requireAuthenticatedUser(authUser);
    const existing = await this.courseRepo.findById(courseId);
    if (!existing) {
      throw Errors.notFound("Course not found");
    }
    requireResourceOwner(user, existing.creatorId, true);
    const updated = await this.courseRepo.updateCourse(courseId, {
      status: CourseStatus.PUBLISHED,
    });
    return toDto(updated);
  }
}
