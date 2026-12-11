# ADR 0001: Atomic Seat Reservation on Booking (D-02)

- **Status:** Accepted
- **Date:** 2026-12-11

## Context

Under high concurrency (e.g., 100 simultaneous buyers racing for the final seat), a naive read-check-write sequence causes lost updates and overselling where `seats_available` drops below `0` or confirmed tickets exceed `total_seats`.

## Decision

Reserve seats inside a PostgreSQL transaction using an atomic conditional update before inserting the booking row:

```sql
UPDATE "events"
SET "seats_available" = "seats_available" - $tickets,
    "updated_at" = NOW()
WHERE "id" = $eventId
  AND "date_time" > $now
  AND "seats_available" >= $tickets
RETURNING ...
```

If zero rows are returned, query the event reason inside the same flow to return `EVENT_NOT_FOUND` (`404`), `EVENT_STARTED` (`409`), or `INSUFFICIENT_SEATS` / `SOLD_OUT` (`409`, with current `seatsAvailable` details). Database `CHECK (seats_available >= 0)` provides defense-in-depth (`DBC-03`).

## Consequences

- Zero overselling even under extreme concurrency (`CON-09`: 100 concurrent buyers for 1 seat yields 1 `201` and 99 `409 SOLD_OUT`).
- No brittle distributed locks or optimistic-retry loops required.
