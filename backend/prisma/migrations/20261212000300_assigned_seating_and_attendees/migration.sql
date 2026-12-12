-- CreateEnum
CREATE TYPE "SeatStatus" AS ENUM ('AVAILABLE', 'BOOKED', 'BLOCKED');

-- AlterTable
ALTER TABLE "events"
  ADD COLUMN IF NOT EXISTS "hasAssignedSeating" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "event_seat_categories" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "eventId" UUID NOT NULL,
  "name" VARCHAR(40) NOT NULL,
  "price" DECIMAL(10, 2) NOT NULL,
  "color" VARCHAR(24) NOT NULL DEFAULT '#6d28d9',
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "event_seat_categories_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "event_seat_categories_price_nonneg" CHECK ("price" >= 0)
);

-- CreateTable
CREATE TABLE "event_seats" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "eventId" UUID NOT NULL,
  "categoryId" UUID NOT NULL,
  "rowLabel" VARCHAR(10) NOT NULL,
  "seatNumber" INTEGER NOT NULL,
  "seatLabel" VARCHAR(20) NOT NULL,
  "status" "SeatStatus" NOT NULL DEFAULT 'AVAILABLE',
  "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "event_seats_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "event_seats_number_pos" CHECK ("seatNumber" >= 1)
);

-- CreateTable
CREATE TABLE "booking_tickets" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "bookingId" UUID NOT NULL,
  "seatId" UUID,
  "seatLabel" VARCHAR(20) NOT NULL,
  "categoryName" VARCHAR(40) NOT NULL,
  "unitPrice" DECIMAL(10, 2) NOT NULL,
  "attendeeName" VARCHAR(100) NOT NULL,
  "attendeeEmail" VARCHAR(255) NOT NULL,
  "attendeePhone" VARCHAR(30),
  "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "booking_tickets_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "booking_tickets_price_nonneg" CHECK ("unitPrice" >= 0)
);

-- Indexes & Foreign Keys
CREATE UNIQUE INDEX "event_seat_categories_eventId_name_key" ON "event_seat_categories"("eventId", "name");
CREATE INDEX "event_seat_categories_eventId_sortOrder_idx" ON "event_seat_categories"("eventId", "sortOrder");

CREATE UNIQUE INDEX "event_seats_eventId_seatLabel_key" ON "event_seats"("eventId", "seatLabel");
CREATE UNIQUE INDEX "event_seats_eventId_rowLabel_seatNumber_key" ON "event_seats"("eventId", "rowLabel", "seatNumber");
CREATE INDEX "event_seats_eventId_status_idx" ON "event_seats"("eventId", "status");

CREATE INDEX "booking_tickets_bookingId_idx" ON "booking_tickets"("bookingId");
CREATE INDEX "booking_tickets_seatId_idx" ON "booking_tickets"("seatId");

ALTER TABLE "event_seat_categories"
  ADD CONSTRAINT "event_seat_categories_eventId_fkey"
  FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "event_seats"
  ADD CONSTRAINT "event_seats_eventId_fkey"
  FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "event_seats"
  ADD CONSTRAINT "event_seats_categoryId_fkey"
  FOREIGN KEY ("categoryId") REFERENCES "event_seat_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "booking_tickets"
  ADD CONSTRAINT "booking_tickets_bookingId_fkey"
  FOREIGN KEY ("bookingId") REFERENCES "bookings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "booking_tickets"
  ADD CONSTRAINT "booking_tickets_seatId_fkey"
  FOREIGN KEY ("seatId") REFERENCES "event_seats"("id") ON DELETE SET NULL ON UPDATE CASCADE;
