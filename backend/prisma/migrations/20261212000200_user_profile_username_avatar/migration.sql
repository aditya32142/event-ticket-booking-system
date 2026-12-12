-- Add optional unique username and optional profile avatar URL/data-URI to users
ALTER TABLE "users"
  ADD COLUMN IF NOT EXISTS "username" VARCHAR(30),
  ADD COLUMN IF NOT EXISTS "avatarUrl" TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS "users_username_key" ON "users"("username");
