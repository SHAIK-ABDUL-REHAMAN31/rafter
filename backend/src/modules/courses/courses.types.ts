import type { CourseStatus } from "@prisma/client";

export interface CourseCreatorSummary {
  id: string;
  username: string;
  displayName: string;
  avatarKey: string | null;
}

export interface CourseRecord {
  id: string;
  creatorId: string;
  title: string;
  description: string;
  category: string;
  level: string;
  status: CourseStatus;
  createdAt: Date;
  updatedAt: Date;
  creator: CourseCreatorSummary;
}

export interface CourseDto {
  id: string;
  creatorId: string;
  creator: CourseCreatorSummary;
  title: string;
  description: string;
  category: string;
  level: string;
  status: CourseStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCourseInput {
  title: string;
  description: string;
  category?: string;
  level?: string;
}

export interface UpdateCourseInput {
  title?: string;
  description?: string;
  category?: string;
  level?: string;
  status?: CourseStatus;
}

export interface CourseRepository {
  createCourse(creatorId: string, input: CreateCourseInput): Promise<CourseRecord>;
  findById(courseId: string): Promise<CourseRecord | null>;
  listPublished(options: {
    q?: string;
    category?: string;
    level?: string;
    limit: number;
    cursor?: { createdAt: Date; id: string };
  }): Promise<CourseRecord[]>;
  updateCourse(courseId: string, input: UpdateCourseInput): Promise<CourseRecord>;
}
