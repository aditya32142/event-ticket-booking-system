-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('BOOKING_CONFIRMED', 'BOOKING_CANCELLED', 'EVENT_UPDATED');

-- AlterTable users
ALTER TABLE "users"
  ALTER COLUMN "passwordHash" DROP NOT NULL,
  ADD COLUMN "googleId" VARCHAR(255);

CREATE UNIQUE INDEX "users_googleId_key" ON "users"("googleId");

-- AlterTable events
ALTER TABLE "events"
  ADD COLUMN "organizerName" VARCHAR(120) NOT NULL DEFAULT 'Eventix Live';

-- AlterTable bookings (backfill existing rows safely for production Neon migration)
ALTER TABLE "bookings"
  ADD COLUMN "ticketCode" VARCHAR(32),
  ADD COLUMN "checkedInAt" TIMESTAMPTZ(6);

UPDATE "bookings"
SET "ticketCode" = 'ETX-' || UPPER(SUBSTRING(REPLACE("id"::text, '-', ''), 1, 10))
WHERE "ticketCode" IS NULL;

ALTER TABLE "bookings"
  ALTER COLUMN "ticketCode" SET NOT NULL;

CREATE UNIQUE INDEX "bookings_ticketCode_key" ON "bookings"("ticketCode");

-- CreateTable notifications
CREATE TABLE "notifications" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "userId" UUID NOT NULL,
    "type" "NotificationType" NOT NULL,
    "title" VARCHAR(140) NOT NULL,
    "message" VARCHAR(500) NOT NULL,
    "eventId" UUID,
    "bookingId" UUID,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "notifications_userId_createdAt_idx" ON "notifications"("userId", "createdAt" DESC);

ALTER TABLE "notifications"
  ADD CONSTRAINT "notifications_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable event_follows
CREATE TABLE "event_follows" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "userId" UUID NOT NULL,
    "eventId" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "event_follows_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "event_follows_userId_eventId_key" ON "event_follows"("userId", "eventId");
CREATE INDEX "event_follows_eventId_idx" ON "event_follows"("eventId");

ALTER TABLE "event_follows"
  ADD CONSTRAINT "event_follows_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "event_follows"
  ADD CONSTRAINT "event_follows_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable organizer_follows
CREATE TABLE "organizer_follows" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "userId" UUID NOT NULL,
    "organizerName" VARCHAR(120) NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "organizer_follows_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "organizer_follows_userId_organizerName_key" ON "organizer_follows"("userId", "organizerName");
CREATE INDEX "organizer_follows_organizerName_idx" ON "organizer_follows"("organizerName");

ALTER TABLE "organizer_follows"
  ADD CONSTRAINT "organizer_follows_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable password_reset_tokens
CREATE TABLE "password_reset_tokens" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "userId" UUID NOT NULL,
    "tokenHash" VARCHAR(64) NOT NULL,
    "expiresAt" TIMESTAMPTZ(6) NOT NULL,
    "usedAt" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "password_reset_tokens_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "password_reset_tokens_tokenHash_key" ON "password_reset_tokens"("tokenHash");
CREATE INDEX "password_reset_tokens_userId_idx" ON "password_reset_tokens"("userId");

ALTER TABLE "password_reset_tokens"
  ADD CONSTRAINT "password_reset_tokens_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
