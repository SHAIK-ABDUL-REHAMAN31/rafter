-- Additive migration for RAFTER Roadmap Phases 0-5
-- Adds profile metadata, bookmarks, communities, projects, polls, post community FK, and pg_trgm search indexes.

-- 1. Enums
DO $$ BEGIN
  CREATE TYPE "BookmarkEntityType" AS ENUM ('POST', 'JOB', 'COURSE', 'EVENT', 'COMMUNITY', 'PROJECT');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "CommunityRole" AS ENUM ('MEMBER', 'MODERATOR', 'ADMIN');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "ProjectStatus" AS ENUM ('RECRUITING', 'ACTIVE', 'OPEN_SOURCE', 'COMPLETED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "ProjectMemberRole" AS ENUM ('OWNER', 'MEMBER', 'PENDING');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 2. Extend profiles
ALTER TABLE "profiles"
  ADD COLUMN IF NOT EXISTS "skills" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS "is_verified" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "onboarded_at" TIMESTAMPTZ(6);

-- 3. Communities
CREATE TABLE IF NOT EXISTS "communities" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "description" TEXT NOT NULL DEFAULT '',
  "category" TEXT NOT NULL DEFAULT 'general',
  "cover_key" TEXT,
  "avatar_key" TEXT,
  "created_by" UUID NOT NULL,
  "is_private" BOOLEAN NOT NULL DEFAULT false,
  "member_count" INTEGER NOT NULL DEFAULT 1,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "communities_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "communities_slug_key" UNIQUE ("slug"),
  CONSTRAINT "communities_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "communities_category_created_at_idx" ON "communities"("category", "created_at" DESC);
CREATE INDEX IF NOT EXISTS "communities_created_at_idx" ON "communities"("created_at" DESC);

CREATE TABLE IF NOT EXISTS "community_members" (
  "community_id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "role" "CommunityRole" NOT NULL DEFAULT 'MEMBER',
  "joined_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "community_members_pkey" PRIMARY KEY ("community_id", "user_id"),
  CONSTRAINT "community_members_community_id_fkey" FOREIGN KEY ("community_id") REFERENCES "communities"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "community_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "community_members_user_id_idx" ON "community_members"("user_id");

-- 4. Optional community FK on posts
ALTER TABLE "posts"
  ADD COLUMN IF NOT EXISTS "community_id" UUID;
DO $$ BEGIN
  ALTER TABLE "posts"
    ADD CONSTRAINT "posts_community_id_fkey" FOREIGN KEY ("community_id") REFERENCES "communities"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
CREATE INDEX IF NOT EXISTS "posts_community_id_created_at_idx" ON "posts"("community_id", "created_at" DESC);

-- 5. Bookmarks
CREATE TABLE IF NOT EXISTS "bookmarks" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "user_id" UUID NOT NULL,
  "entity_type" "BookmarkEntityType" NOT NULL,
  "entity_id" UUID NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "bookmarks_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "bookmarks_user_id_entity_type_entity_id_key" UNIQUE ("user_id", "entity_type", "entity_id"),
  CONSTRAINT "bookmarks_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "bookmarks_user_id_entity_type_created_at_idx" ON "bookmarks"("user_id", "entity_type", "created_at" DESC);
CREATE INDEX IF NOT EXISTS "bookmarks_user_id_created_at_idx" ON "bookmarks"("user_id", "created_at" DESC);

-- 6. Projects
CREATE TABLE IF NOT EXISTS "projects" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "owner_id" UUID NOT NULL,
  "title" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "description" TEXT NOT NULL DEFAULT '',
  "status" "ProjectStatus" NOT NULL DEFAULT 'RECRUITING',
  "repo_url" TEXT,
  "demo_url" TEXT,
  "skills" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "cover_key" TEXT,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "projects_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "projects_slug_key" UNIQUE ("slug"),
  CONSTRAINT "projects_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "projects_status_created_at_idx" ON "projects"("status", "created_at" DESC);
CREATE INDEX IF NOT EXISTS "projects_owner_id_created_at_idx" ON "projects"("owner_id", "created_at" DESC);

CREATE TABLE IF NOT EXISTS "project_members" (
  "project_id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "role" "ProjectMemberRole" NOT NULL DEFAULT 'PENDING',
  "joined_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "project_members_pkey" PRIMARY KEY ("project_id", "user_id"),
  CONSTRAINT "project_members_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "project_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "project_members_user_id_idx" ON "project_members"("user_id");

-- 7. Polls
CREATE TABLE IF NOT EXISTS "polls" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "post_id" UUID NOT NULL,
  "ends_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "polls_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "polls_post_id_key" UNIQUE ("post_id"),
  CONSTRAINT "polls_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "posts"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "poll_options" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "poll_id" UUID NOT NULL,
  "label" TEXT NOT NULL,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "poll_options_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "poll_options_poll_id_fkey" FOREIGN KEY ("poll_id") REFERENCES "polls"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "poll_options_poll_id_sort_order_idx" ON "poll_options"("poll_id", "sort_order");

CREATE TABLE IF NOT EXISTS "poll_votes" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "poll_id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "option_id" UUID NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "poll_votes_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "poll_votes_poll_id_user_id_key" UNIQUE ("poll_id", "user_id"),
  CONSTRAINT "poll_votes_poll_id_fkey" FOREIGN KEY ("poll_id") REFERENCES "polls"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "poll_votes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "poll_votes_option_id_fkey" FOREIGN KEY ("option_id") REFERENCES "poll_options"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "poll_votes_option_id_idx" ON "poll_votes"("option_id");

-- 8. pg_trgm search indexes (safe idempotent creation)
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS "profiles_username_trgm_idx" ON "profiles" USING gin ("username" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "profiles_display_name_trgm_idx" ON "profiles" USING gin ("display_name" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "profiles_headline_trgm_idx" ON "profiles" USING gin ("headline" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "posts_body_trgm_idx" ON "posts" USING gin ("body" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "jobs_title_trgm_idx" ON "jobs" USING gin ("title" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "events_title_trgm_idx" ON "events" USING gin ("title" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "courses_title_trgm_idx" ON "courses" USING gin ("title" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "communities_name_trgm_idx" ON "communities" USING gin ("name" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "projects_title_trgm_idx" ON "projects" USING gin ("title" gin_trgm_ops);
