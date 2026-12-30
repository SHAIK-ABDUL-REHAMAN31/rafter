import { CourseStatus, EventStatus, JobStatus, PostVisibility, type PrismaClient } from "@prisma/client";
import type { SearchQueryOptions, SearchRepository, UnifiedSearchResultDto } from "./search.types";

export class PrismaSearchRepository implements SearchRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async search(options: SearchQueryOptions): Promise<UnifiedSearchResultDto> {
    const { q, type, limit, viewerId, blockedUserIds, connectedUserIds } = options;
    const include = (target: string) => type === "all" || type === target;

    const [peopleRows, postRows, jobRows, eventRows, courseRows, communityRows, projectRows] =
      await Promise.all([
        include("people")
          ? this.prisma.profile.findMany({
              where: {
                isActive: true,
                profileVisibility: "PUBLIC",
                ...(blockedUserIds.length > 0 ? { id: { notIn: blockedUserIds } } : {}),
                OR: [
                  { username: { contains: q, mode: "insensitive" } },
                  { displayName: { contains: q, mode: "insensitive" } },
                  { headline: { contains: q, mode: "insensitive" } },
                ],
              },
              select: {
                id: true,
                username: true,
                displayName: true,
                headline: true,
                avatarKey: true,
                isVerified: true,
              },
              take: limit,
              orderBy: [{ isVerified: "desc" }, { createdAt: "desc" }],
            })
          : Promise.resolve([]),

        include("posts")
          ? this.prisma.post.findMany({
              where: {
                deletedAt: null,
                body: { contains: q, mode: "insensitive" },
                author: {
                  isActive: true,
                  ...(blockedUserIds.length > 0 ? { id: { notIn: blockedUserIds } } : {}),
                },
                OR: [
                  { visibility: PostVisibility.PUBLIC },
                  ...(viewerId ? [{ authorId: viewerId }] : []),
                  ...(connectedUserIds.length > 0
                    ? [
                        {
                          authorId: { in: connectedUserIds },
                          visibility: PostVisibility.CONNECTIONS,
                        },
                      ]
                    : []),
                ],
              },
              select: {
                id: true,
                authorId: true,
                body: true,
                createdAt: true,
                author: {
                  select: { username: true, displayName: true },
                },
              },
              take: limit,
              orderBy: [{ createdAt: "desc" }],
            })
          : Promise.resolve([]),

        include("jobs")
          ? this.prisma.job.findMany({
              where: {
                status: JobStatus.PUBLISHED,
                OR: [
                  { title: { contains: q, mode: "insensitive" } },
                  { description: { contains: q, mode: "insensitive" } },
                  { location: { contains: q, mode: "insensitive" } },
                ],
              },
              select: {
                id: true,
                title: true,
                location: true,
                workplaceType: true,
                employmentType: true,
                company: { select: { name: true } },
              },
              take: limit,
              orderBy: [{ createdAt: "desc" }],
            })
          : Promise.resolve([]),

        include("events")
          ? this.prisma.event.findMany({
              where: {
                status: EventStatus.PUBLISHED,
                OR: [
                  { title: { contains: q, mode: "insensitive" } },
                  { description: { contains: q, mode: "insensitive" } },
                  { location: { contains: q, mode: "insensitive" } },
                ],
              },
              select: { id: true, title: true, location: true, startsAt: true },
              take: limit,
              orderBy: [{ startsAt: "asc" }],
            })
          : Promise.resolve([]),

        include("courses")
          ? this.prisma.course.findMany({
              where: {
                status: CourseStatus.PUBLISHED,
                OR: [
                  { title: { contains: q, mode: "insensitive" } },
                  { description: { contains: q, mode: "insensitive" } },
                  { category: { contains: q, mode: "insensitive" } },
                ],
              },
              select: { id: true, title: true, category: true, level: true },
              take: limit,
              orderBy: [{ createdAt: "desc" }],
            })
          : Promise.resolve([]),

        include("communities")
          ? this.prisma.community.findMany({
              where: {
                OR: [
                  { name: { contains: q, mode: "insensitive" } },
                  { description: { contains: q, mode: "insensitive" } },
                  { category: { contains: q, mode: "insensitive" } },
                ],
              },
              select: { id: true, name: true, slug: true, category: true, memberCount: true },
              take: limit,
              orderBy: [{ memberCount: "desc" }],
            })
          : Promise.resolve([]),

        include("projects")
          ? this.prisma.project.findMany({
              where: {
                OR: [
                  { title: { contains: q, mode: "insensitive" } },
                  { description: { contains: q, mode: "insensitive" } },
                ],
              },
              select: { id: true, title: true, slug: true, status: true, skills: true },
              take: limit,
              orderBy: [{ createdAt: "desc" }],
            })
          : Promise.resolve([]),
      ]);

    return {
      query: q,
      type,
      people: peopleRows,
      posts: postRows.map((p) => ({
        id: p.id,
        authorId: p.authorId,
        authorUsername: p.author.username,
        authorDisplayName: p.author.displayName,
        body: p.body,
        createdAt: p.createdAt.toISOString(),
      })),
      jobs: jobRows.map((j) => ({
        id: j.id,
        title: j.title,
        companyName: j.company.name,
        location: j.location,
        workplaceType: j.workplaceType,
        employmentType: j.employmentType,
      })),
      events: eventRows.map((e) => ({
        id: e.id,
        title: e.title,
        location: e.location,
        startsAt: e.startsAt.toISOString(),
      })),
      courses: courseRows,
      communities: communityRows,
      projects: projectRows,
    };
  }
}
