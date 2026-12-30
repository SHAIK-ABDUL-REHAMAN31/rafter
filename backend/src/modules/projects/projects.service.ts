import { ProjectMemberRole, type ProjectStatus } from "@prisma/client";
import { requireAuthenticatedUser, requireResourceOwner } from "../../core/policies/authorization";
import type { AuthenticatedUser } from "../../types/express";
import { Errors } from "../../utils/errors";
import {
  buildPaginatedResult,
  decodeCursor,
  type PaginatedResult,
} from "../../utils/pagination";
import type { ProfileRepository } from "../profiles/profiles.types";
import type {
  CreateProjectInput,
  ProjectDto,
  ProjectRecord,
  ProjectRepository,
  UpdateProjectInput,
} from "./projects.types";

function slugify(value: string): string {
  const base = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || "project"}-${suffix}`.slice(0, 60);
}

function toProjectDto(record: ProjectRecord): ProjectDto {
  return {
    id: record.id,
    ownerId: record.ownerId,
    owner: record.owner,
    title: record.title,
    slug: record.slug,
    description: record.description,
    status: record.status,
    repoUrl: record.repoUrl,
    demoUrl: record.demoUrl,
    skills: record.skills,
    coverKey: record.coverKey,
    memberCount: record.memberCount,
    viewerRole: record.viewerRole,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

export class ProjectService {
  constructor(
    private readonly projectRepo: ProjectRepository,
    private readonly profileRepo: ProfileRepository,
  ) {}

  async createProject(
    authUser: AuthenticatedUser | undefined,
    input: CreateProjectInput,
  ): Promise<ProjectDto> {
    const user = requireAuthenticatedUser(authUser);
    await this.profileRepo.ensureProfile(user.id, user.email);
    const slug = input.slug ? input.slug.toLowerCase() : slugify(input.title);
    const created = await this.projectRepo.createProject(user.id, { ...input, slug });
    return toProjectDto(created);
  }

  async getProject(idOrSlug: string, viewer?: AuthenticatedUser): Promise<ProjectDto> {
    const found = await this.projectRepo.findByIdentifier(idOrSlug, viewer?.id);
    if (!found) {
      throw Errors.notFound("Project not found");
    }
    return toProjectDto(found);
  }

  async listProjects(
    viewer: AuthenticatedUser | undefined,
    query: { q?: string; status?: ProjectStatus; limit: number; cursor?: string },
  ): Promise<PaginatedResult<ProjectDto>> {
    const cursor = query.cursor ? decodeCursor(query.cursor) : undefined;
    const rows = await this.projectRepo.listProjects({
      viewerId: viewer?.id,
      q: query.q,
      status: query.status,
      limit: query.limit,
      cursor,
    });
    const pageResult = buildPaginatedResult(rows, query.limit);
    return {
      data: pageResult.data.map(toProjectDto),
      page: pageResult.page,
    };
  }

  async updateProject(
    idOrSlug: string,
    authUser: AuthenticatedUser | undefined,
    input: UpdateProjectInput,
  ): Promise<ProjectDto> {
    const user = requireAuthenticatedUser(authUser);
    const existing = await this.projectRepo.findByIdentifier(idOrSlug, user.id);
    if (!existing) {
      throw Errors.notFound("Project not found");
    }
    requireResourceOwner(user, existing.ownerId, true);
    const updated = await this.projectRepo.updateProject(existing.id, input, user.id);
    return toProjectDto(updated);
  }

  async requestJoin(
    idOrSlug: string,
    authUser: AuthenticatedUser | undefined,
  ): Promise<ProjectDto> {
    const user = requireAuthenticatedUser(authUser);
    await this.profileRepo.ensureProfile(user.id, user.email);
    const existing = await this.projectRepo.findByIdentifier(idOrSlug, user.id);
    if (!existing) {
      throw Errors.notFound("Project not found");
    }
    const updated = await this.projectRepo.requestJoin(existing.id, user.id);
    return toProjectDto(updated);
  }

  async respondToJoinRequest(
    idOrSlug: string,
    targetUserId: string,
    action: "APPROVE" | "REJECT",
    authUser: AuthenticatedUser | undefined,
  ): Promise<ProjectDto> {
    const user = requireAuthenticatedUser(authUser);
    const existing = await this.projectRepo.findByIdentifier(idOrSlug, user.id);
    if (!existing) {
      throw Errors.notFound("Project not found");
    }
    requireResourceOwner(user, existing.ownerId, true);
    if (targetUserId === existing.ownerId) {
      throw Errors.badRequest("Cannot change project owner membership");
    }
    const updated = await this.projectRepo.updateMemberRole(
      existing.id,
      targetUserId,
      action === "APPROVE" ? ProjectMemberRole.MEMBER : "REJECT",
      user.id,
    );
    return toProjectDto(updated);
  }
}
