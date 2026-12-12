-- Set SQL default on bookings.ticketCode so direct inserts/seeds auto-generate unique ETX-* codes
ALTER TABLE "bookings"
  ALTER COLUMN "ticketCode" SET DEFAULT ('ETX-' || UPPER(SUBSTRING(REPLACE(gen_random_uuid()::text, '-', ''), 1, 10)));
