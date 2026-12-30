import { Prisma, ProjectMemberRole, ProjectStatus, type PrismaClient } from "@prisma/client";
import { Errors } from "../../utils/errors";
import type {
  CreateProjectInput,
  ProjectRecord,
  ProjectRepository,
  UpdateProjectInput,
} from "./projects.types";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type ProjectRow = Prisma.ProjectGetPayload<{
  include: {
    owner: {
      select: { id: true; username: true; displayName: true; avatarKey: true };
    };
    members: {
      select: { userId: true; role: true };
    };
  };
}>;

function mapRow(row: ProjectRow, viewerId?: string): ProjectRecord {
  const viewerMembership = viewerId
    ? row.members.find((m) => m.userId === viewerId)
    : undefined;
  const acceptedMembers = row.members.filter((m) => m.role !== ProjectMemberRole.PENDING);
  return {
    id: row.id,
    ownerId: row.ownerId,
    owner: row.owner,
    title: row.title,
    slug: row.slug,
    description: row.description,
    status: row.status,
    repoUrl: row.repoUrl,
    demoUrl: row.demoUrl,
    skills: row.skills,
    coverKey: row.coverKey,
    memberCount: Math.max(1, acceptedMembers.length),
    viewerRole: viewerMembership?.role ?? null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

const PROJECT_INCLUDE = {
  owner: {
    select: { id: true, username: true, displayName: true, avatarKey: true },
  },
  members: {
    select: { userId: true, role: true },
  },
} satisfies Prisma.ProjectInclude;

export class PrismaProjectRepository implements ProjectRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async createProject(
    ownerId: string,
    input: CreateProjectInput & { slug: string },
  ): Promise<ProjectRecord> {
    try {
      const created = await this.prisma.project.create({
        data: {
          ownerId,
          title: input.title,
          slug: input.slug,
          description: input.description ?? "",
          status: input.status ?? ProjectStatus.RECRUITING,
          repoUrl: input.repoUrl ?? null,
          demoUrl: input.demoUrl ?? null,
          skills: input.skills ?? [],
          members: {
            create: { userId: ownerId, role: ProjectMemberRole.OWNER },
          },
        },
        include: PROJECT_INCLUDE,
      });
      return mapRow(created, ownerId);
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        throw Errors.conflict("A project with this slug already exists");
      }
      throw err;
    }
  }

  async findByIdentifier(idOrSlug: string, viewerId?: string): Promise<ProjectRecord | null> {
    const where = UUID_REGEX.test(idOrSlug)
      ? { id: idOrSlug }
      : { slug: idOrSlug.toLowerCase() };
    const row = await this.prisma.project.findUnique({
      where,
      include: PROJECT_INCLUDE,
    });
    return row ? mapRow(row, viewerId) : null;
  }

  async listProjects(options: {
    viewerId?: string;
    q?: string;
    status?: ProjectStatus;
    limit: number;
    cursor?: { createdAt: Date; id: string };
  }): Promise<ProjectRecord[]> {
    const { viewerId, q, status, limit, cursor } = options;
    const rows = await this.prisma.project.findMany({
      where: {
        ...(status ? { status } : {}),
        ...(q
          ? {
              OR: [
                { title: { contains: q, mode: "insensitive" } },
                { description: { contains: q, mode: "insensitive" } },
              ],
            }
          : {}),
        ...(cursor
          ? {
              OR: [
                { createdAt: { lt: cursor.createdAt } },
                { createdAt: cursor.createdAt, id: { lt: cursor.id } },
              ],
            }
          : {}),
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: limit + 1,
      include: PROJECT_INCLUDE,
    });
    return rows.map((row) => mapRow(row, viewerId));
  }

  async updateProject(
    id: string,
    input: UpdateProjectInput,
    viewerId?: string,
  ): Promise<ProjectRecord> {
    const updated = await this.prisma.project.update({
      where: { id },
      data: {
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.repoUrl !== undefined ? { repoUrl: input.repoUrl } : {}),
        ...(input.demoUrl !== undefined ? { demoUrl: input.demoUrl } : {}),
        ...(input.skills !== undefined ? { skills: input.skills } : {}),
        ...(input.coverKey !== undefined ? { coverKey: input.coverKey } : {}),
      },
      include: PROJECT_INCLUDE,
    });
    return mapRow(updated, viewerId);
  }

  async requestJoin(projectId: string, userId: string): Promise<ProjectRecord> {
    await this.prisma.projectMember.upsert({
      where: { projectId_userId: { projectId, userId } },
      create: { projectId, userId, role: ProjectMemberRole.PENDING },
      update: {},
    });
    const row = await this.prisma.project.findUniqueOrThrow({
      where: { id: projectId },
      include: PROJECT_INCLUDE,
    });
    return mapRow(row, userId);
  }

  async updateMemberRole(
    projectId: string,
    userId: string,
    role: ProjectMemberRole | "REJECT",
    viewerId?: string,
  ): Promise<ProjectRecord> {
    if (role === "REJECT") {
      await this.prisma.projectMember.deleteMany({
        where: { projectId, userId },
      });
    } else {
      await this.prisma.projectMember.update({
        where: { projectId_userId: { projectId, userId } },
        data: { role },
      });
    }
    const row = await this.prisma.project.findUniqueOrThrow({
      where: { id: projectId },
      include: PROJECT_INCLUDE,
    });
    return mapRow(row, viewerId);
  }
}
