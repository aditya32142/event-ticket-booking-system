# ADR 0003: Immutable Seat Counts on Event Update (D-05)

- **Status:** Accepted
- **Date:** 2026-12-11

## Context

Allowing `PUT /api/events/:id` to overwrite `seatsAvailable` or `totalSeats` directly can silently invalidate active bookings or violate seat conservation (`totalSeats - seatsAvailable = SUM(confirmed tickets)`).

## Decision

Exclude `seatsAvailable` and `totalSeats` from `PUT /api/events/:id` request schemas and service updates. All capacity expansion goes exclusively through `POST /api/events/:id/add-seats`, which atomically increments both `seats_available` and `total_seats` by a strictly positive integer (`1..1,000,000`).

## Consequences

- Seat accounting invariant `I2` (`seatsAvailable + confirmedBooked == totalSeats`) is preserved across all updates.
- The Edit Event UI displays current `seatsAvailable / totalSeats` as read-only metadata with guidance pointing admins to the `Add seats` action.
