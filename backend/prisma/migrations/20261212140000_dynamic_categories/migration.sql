-- CreateTable
CREATE TABLE "categories" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" VARCHAR(60) NOT NULL,
    "slug" VARCHAR(60) NOT NULL,
    "description" VARCHAR(300),
    "imageUrl" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "categories_slug_key" ON "categories"("slug");

-- CreateIndex
CREATE INDEX "categories_isActive_sortOrder_idx" ON "categories"("isActive", "sortOrder");

-- Seed existing 4 core categories so existing events preserve associations
INSERT INTO "categories" ("name", "slug", "description", "imageUrl", "isActive", "sortOrder")
VALUES
  ('Concert', 'concert', 'Arena tours, indie nights & festivals', '/images/events/concert-2.webp', true, 1),
  ('Conference', 'conference', 'Tech summits, keynotes & workshops', '/images/events/conference-1.webp', true, 2),
  ('Sports', 'sports', 'Championship finals & stadium matches', '/images/events/sports-3.webp', true, 3),
  ('Theatre', 'theatre', 'Stage plays, symphony & performing arts', '/images/events/theatre-2.webp', true, 4)
ON CONFLICT ("slug") DO NOTHING;

-- AlterTable: convert enum column to VARCHAR(60) losslessly
ALTER TABLE "events"
  ALTER COLUMN "category" TYPE VARCHAR(60) USING LOWER("category"::text);

-- DropEnum
DROP TYPE IF EXISTS "EventCategory";

-- AddForeignKey
ALTER TABLE "events"
  ADD CONSTRAINT "events_category_fkey"
  FOREIGN KEY ("category") REFERENCES "categories"("slug")
  ON DELETE RESTRICT ON UPDATE CASCADE;
