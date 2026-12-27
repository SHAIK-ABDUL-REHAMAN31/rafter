-- RAFTER Phase 2 Row Level Security (RLS) Baseline
-- Defense-in-depth policies for Supabase PostgreSQL when browser clients are restricted.
-- Note: The Node.js backend enforces ownership and visibility explicitly in the service layer.

ALTER TABLE "profiles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "user_settings" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "connections" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "posts" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "post_media" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "comments" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "reactions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "companies" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "company_members" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "jobs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "job_applications" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "notifications" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "blocks" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "reports" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "audit_events" ENABLE ROW LEVEL SECURITY;

-- Profiles: public profiles readable, own profile readable/updatable
CREATE POLICY "profiles_select_public_or_own" ON "profiles"
  FOR SELECT
  USING (
    "is_active" = true AND (
      "profile_visibility" = 'PUBLIC'
      OR auth.uid() = "id"
    )
  );

CREATE POLICY "profiles_update_own" ON "profiles"
  FOR UPDATE
  USING (auth.uid() = "id")
  WITH CHECK (auth.uid() = "id");

-- User settings: strictly owner-only
CREATE POLICY "user_settings_owner_all" ON "user_settings"
  FOR ALL
  USING (auth.uid() = "user_id")
  WITH CHECK (auth.uid() = "user_id");

-- Connections: participants only
CREATE POLICY "connections_participant_select" ON "connections"
  FOR SELECT
  USING (auth.uid() = "requester_id" OR auth.uid() = "recipient_id");

-- Posts: public non-deleted posts or own posts (excluding blocks)
CREATE POLICY "posts_select_visible" ON "posts"
  FOR SELECT
  USING (
    "deleted_at" IS NULL
    AND (
      "visibility" = 'PUBLIC'
      OR auth.uid() = "author_id"
    )
    AND NOT EXISTS (
      SELECT 1 FROM "blocks" b
      WHERE (b."blocker_id" = "posts"."author_id" AND b."blocked_id" = auth.uid())
         OR (b."blocker_id" = auth.uid() AND b."blocked_id" = "posts"."author_id")
    )
  );

CREATE POLICY "posts_mutate_own" ON "posts"
  FOR ALL
  USING (auth.uid() = "author_id")
  WITH CHECK (auth.uid() = "author_id");

-- Comments: owner mutations, visible on accessible non-deleted posts
CREATE POLICY "comments_mutate_own" ON "comments"
  FOR ALL
  USING (auth.uid() = "author_id")
  WITH CHECK (auth.uid() = "author_id");

-- Reactions: owner mutations
CREATE POLICY "reactions_mutate_own" ON "reactions"
  FOR ALL
  USING (auth.uid() = "user_id")
  WITH CHECK (auth.uid() = "user_id");

-- Notifications: strictly recipient-only
CREATE POLICY "notifications_recipient_select" ON "notifications"
  FOR SELECT
  USING (auth.uid() = "recipient_id");

CREATE POLICY "notifications_recipient_update" ON "notifications"
  FOR UPDATE
  USING (auth.uid() = "recipient_id")
  WITH CHECK (auth.uid() = "recipient_id");

-- Blocks: strictly blocker-only
CREATE POLICY "blocks_owner_all" ON "blocks"
  FOR ALL
  USING (auth.uid() = "blocker_id")
  WITH CHECK (auth.uid() = "blocker_id");

-- Job applications: strictly applicant-only (recruiters go through verified backend API)
CREATE POLICY "job_applications_applicant_select" ON "job_applications"
  FOR SELECT
  USING (auth.uid() = "applicant_id");

-- Messaging & Uploads (Phases 9-10)
ALTER TABLE "conversations" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "conversation_members" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "messages" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "message_attachments" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "uploads" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "conversation_members_select_own" ON "conversation_members"
  FOR SELECT
  USING (auth.uid() = "user_id");

CREATE POLICY "conversations_select_member" ON "conversations"
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM "conversation_members" cm
      WHERE cm."conversation_id" = "conversations"."id"
        AND cm."user_id" = auth.uid()
    )
  );

CREATE POLICY "messages_select_member" ON "messages"
  FOR SELECT
  USING (
    "deleted_at" IS NULL
    AND EXISTS (
      SELECT 1 FROM "conversation_members" cm
      WHERE cm."conversation_id" = "messages"."conversation_id"
        AND cm."user_id" = auth.uid()
    )
  );

CREATE POLICY "uploads_owner_all" ON "uploads"
  FOR ALL
  USING (auth.uid() = "owner_id")
  WITH CHECK (auth.uid() = "owner_id");

-- Events & Courses (AWS Deployment Handbook Section 6)
ALTER TABLE "events" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "event_registrations" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "courses" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "events_select_published_or_own" ON "events"
  FOR SELECT
  USING ("status" = 'PUBLISHED' OR auth.uid() = "creator_id");

CREATE POLICY "events_mutate_own" ON "events"
  FOR ALL
  USING (auth.uid() = "creator_id")
  WITH CHECK (auth.uid() = "creator_id");

CREATE POLICY "event_registrations_owner_all" ON "event_registrations"
  FOR ALL
  USING (auth.uid() = "user_id")
  WITH CHECK (auth.uid() = "user_id");

CREATE POLICY "courses_select_published_or_own" ON "courses"
  FOR SELECT
  USING ("status" = 'PUBLISHED' OR auth.uid() = "creator_id");

CREATE POLICY "courses_mutate_own" ON "courses"
  FOR ALL
  USING (auth.uid() = "creator_id")
  WITH CHECK (auth.uid() = "creator_id");
