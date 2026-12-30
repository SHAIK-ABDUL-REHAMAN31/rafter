import type { ProjectMemberRole, ProjectStatus } from "@prisma/client";

export interface ProjectOwnerSummary {
  id: string;
  username: string;
  displayName: string;
  avatarKey: string | null;
}

export interface ProjectRecord {
  id: string;
  ownerId: string;
  owner: ProjectOwnerSummary;
  title: string;
  slug: string;
  description: string;
  status: ProjectStatus;
  repoUrl: string | null;
  demoUrl: string | null;
  skills: string[];
  coverKey: string | null;
  memberCount: number;
  viewerRole: ProjectMemberRole | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProjectDto {
  id: string;
  ownerId: string;
  owner: ProjectOwnerSummary;
  title: string;
  slug: string;
  description: string;
  status: ProjectStatus;
  repoUrl: string | null;
  demoUrl: string | null;
  skills: string[];
  coverKey: string | null;
  memberCount: number;
  viewerRole: ProjectMemberRole | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProjectInput {
  title: string;
  slug?: string;
  description?: string;
  status?: ProjectStatus;
  repoUrl?: string | null;
  demoUrl?: string | null;
  skills?: string[];
}

export interface UpdateProjectInput {
  title?: string;
  description?: string;
  status?: ProjectStatus;
  repoUrl?: string | null;
  demoUrl?: string | null;
  skills?: string[];
  coverKey?: string | null;
}

export interface ProjectRepository {
  createProject(ownerId: string, input: CreateProjectInput & { slug: string }): Promise<ProjectRecord>;
  findByIdentifier(idOrSlug: string, viewerId?: string): Promise<ProjectRecord | null>;
  listProjects(options: {
    viewerId?: string;
    q?: string;
    status?: ProjectStatus;
    limit: number;
    cursor?: { createdAt: Date; id: string };
  }): Promise<ProjectRecord[]>;
  updateProject(id: string, input: UpdateProjectInput, viewerId?: string): Promise<ProjectRecord>;
  requestJoin(projectId: string, userId: string): Promise<ProjectRecord>;
  updateMemberRole(
    projectId: string,
    userId: string,
    role: ProjectMemberRole | "REJECT",
    viewerId?: string,
  ): Promise<ProjectRecord>;
}
