-- RAFTER Phases 6-10 Migration:
-- 1. Updates for Companies, JobApplications, Notifications dedupeKey
-- 2. Messaging tables (conversations, conversation_members, messages, message_attachments)
-- 3. S3 Uploads table (uploads)
-- 4. Supabase auth.users -> public.profiles + public.user_settings sync trigger & backfill

CREATE TYPE "ConversationType" AS ENUM ('DIRECT', 'GROUP');
CREATE TYPE "UploadPurpose" AS ENUM ('AVATAR', 'COVER', 'POST_MEDIA', 'COMPANY_LOGO', 'RESUME', 'MESSAGE_ATTACHMENT');
CREATE TYPE "UploadStatus" AS ENUM ('PENDING', 'COMPLETED', 'DELETED');

ALTER TABLE "companies"
  ADD COLUMN IF NOT EXISTS "is_verified" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "job_applications"
  ADD COLUMN IF NOT EXISTS "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE "notifications"
  ADD COLUMN IF NOT EXISTS "dedupe_key" TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS "notifications_recipient_id_dedupe_key_key"
  ON "notifications"("recipient_id", "dedupe_key");

-- Messaging tables (Phase 9)
CREATE TABLE "conversations" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "type" "ConversationType" NOT NULL DEFAULT 'DIRECT',
    "direct_pair_key" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "conversations_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "conversations_direct_pair_key_key" ON "conversations"("direct_pair_key");
CREATE INDEX "conversations_updated_at_idx" ON "conversations"("updated_at" DESC);

CREATE TABLE "conversation_members" (
    "conversation_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "joined_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_read_at" TIMESTAMPTZ(6),
    CONSTRAINT "conversation_members_pkey" PRIMARY KEY ("conversation_id", "user_id"),
    CONSTRAINT "conversation_members_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "conversation_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "conversation_members_user_id_idx" ON "conversation_members"("user_id");

CREATE TABLE "messages" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "conversation_id" UUID NOT NULL,
    "sender_id" UUID NOT NULL,
    "body" TEXT NOT NULL,
    "client_message_id" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "edited_at" TIMESTAMPTZ(6),
    "deleted_at" TIMESTAMPTZ(6),
    CONSTRAINT "messages_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "messages_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "messages_sender_id_fkey" FOREIGN KEY ("sender_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "messages_conversation_id_sender_id_client_message_id_key"
  ON "messages"("conversation_id", "sender_id", "client_message_id");
CREATE INDEX "messages_conversation_id_created_at_idx" ON "messages"("conversation_id", "created_at" DESC);

CREATE TABLE "message_attachments" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "message_id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "s3_key" TEXT NOT NULL,
    "media_type" TEXT NOT NULL,
    "size_bytes" BIGINT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "message_attachments_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "message_attachments_size_positive_chk" CHECK ("size_bytes" > 0),
    CONSTRAINT "message_attachments_message_id_fkey" FOREIGN KEY ("message_id") REFERENCES "messages"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "message_attachments_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "message_attachments_message_id_idx" ON "message_attachments"("message_id");

-- S3 Uploads table (Phase 10)
CREATE TABLE "uploads" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "owner_id" UUID NOT NULL,
    "purpose" "UploadPurpose" NOT NULL,
    "s3_key" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "size_bytes" BIGINT NOT NULL,
    "status" "UploadStatus" NOT NULL DEFAULT 'PENDING',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMPTZ(6),
    "deleted_at" TIMESTAMPTZ(6),
    CONSTRAINT "uploads_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "uploads_size_positive_chk" CHECK ("size_bytes" > 0),
    CONSTRAINT "uploads_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "uploads_s3_key_key" ON "uploads"("s3_key");
CREATE INDEX "uploads_owner_id_status_created_at_idx" ON "uploads"("owner_id", "status", "created_at" DESC);

-- Supabase Auth -> public.profiles & public.user_settings sync function + backfill
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  base_username TEXT;
  candidate_username TEXT;
  display_text TEXT;
BEGIN
  base_username := LOWER(REGEXP_REPLACE(COALESCE(SPLIT_PART(NEW.email, '@', 1), 'rafter'), '[^a-z0-9._-]', '', 'g'));
  IF LENGTH(base_username) < 2 THEN
    base_username := 'rafter';
  END IF;
  candidate_username := LEFT(base_username, 18) || '_' || LEFT(REPLACE(NEW.id::TEXT, '-', ''), 8);

  display_text := COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data ->> 'full_name'), ''),
    NULLIF(TRIM(NEW.raw_user_meta_data ->> 'name'), ''),
    NULLIF(SPLIT_PART(NEW.email, '@', 1), ''),
    'Rafter Builder'
  );

  INSERT INTO public.profiles (id, username, display_name)
  VALUES (NEW.id, candidate_username, LEFT(display_text, 80))
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_settings (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'auth' AND table_name = 'users'
  ) THEN
    DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
    CREATE TRIGGER on_auth_user_created
      AFTER INSERT ON auth.users
      FOR EACH ROW
      EXECUTE FUNCTION public.handle_new_auth_user();

    -- Backfill any existing Supabase auth.users that do not yet have public.profiles rows
    INSERT INTO public.profiles (id, username, display_name)
    SELECT
      u.id,
      LEFT(
        COALESCE(
          NULLIF(LOWER(REGEXP_REPLACE(SPLIT_PART(u.email, '@', 1), '[^a-z0-9._-]', '', 'g')), ''),
          'rafter'
        ),
        18
      ) || '_' || LEFT(REPLACE(u.id::TEXT, '-', ''), 8),
      LEFT(
        COALESCE(
          NULLIF(TRIM(u.raw_user_meta_data ->> 'full_name'), ''),
          NULLIF(TRIM(u.raw_user_meta_data ->> 'name'), ''),
          NULLIF(SPLIT_PART(u.email, '@', 1), ''),
          'Rafter Builder'
        ),
        80
      )
    FROM auth.users u
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO public.user_settings (user_id)
    SELECT p.id FROM public.profiles p
    ON CONFLICT (user_id) DO NOTHING;
  END IF;
END $$;
