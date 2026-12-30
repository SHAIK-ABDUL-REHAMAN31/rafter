export type SearchEntityType =
  | "all"
  | "people"
  | "posts"
  | "jobs"
  | "events"
  | "courses"
  | "communities"
  | "projects";

export interface SearchPersonItem {
  id: string;
  username: string;
  displayName: string;
  headline: string;
  avatarKey: string | null;
  isVerified: boolean;
}

export interface SearchPostItem {
  id: string;
  authorId: string;
  authorUsername: string;
  authorDisplayName: string;
  body: string;
  createdAt: string;
}

export interface SearchJobItem {
  id: string;
  title: string;
  companyName: string;
  location: string;
  workplaceType: string;
  employmentType: string;
}

export interface SearchEventItem {
  id: string;
  title: string;
  location: string;
  startsAt: string;
}

export interface SearchCourseItem {
  id: string;
  title: string;
  category: string;
  level: string;
}

export interface SearchCommunityItem {
  id: string;
  name: string;
  slug: string;
  category: string;
  memberCount: number;
}

export interface SearchProjectItem {
  id: string;
  title: string;
  slug: string;
  status: string;
  skills: string[];
}

export interface UnifiedSearchResultDto {
  query: string;
  type: SearchEntityType;
  people: SearchPersonItem[];
  posts: SearchPostItem[];
  jobs: SearchJobItem[];
  events: SearchEventItem[];
  courses: SearchCourseItem[];
  communities: SearchCommunityItem[];
  projects: SearchProjectItem[];
}

export interface SearchQueryOptions {
  q: string;
  type: SearchEntityType;
  limit: number;
  viewerId?: string;
  blockedUserIds: string[];
  connectedUserIds: string[];
}

export interface SearchRepository {
  search(options: SearchQueryOptions): Promise<UnifiedSearchResultDto>;
}
