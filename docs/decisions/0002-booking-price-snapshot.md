# ADR 0002: Immutable Price Snapshot at Booking Time (D-04)

- **Status:** Accepted
- **Date:** 2026-12-11

## Context

Administrators can update an event's `ticketPrice` after earlier customers have already purchased tickets. Historical receipts and booking records must remain accurate even when future prices change.

## Decision

Store both `unit_price` (copied from `events.ticket_price` inside the atomic booking transaction) and `total_price` (`unit_price * tickets` calculated in integer cents to avoid IEEE-754 floating-point drift) directly on the `bookings` table.

## Consequences

- Past bookings always display the exact amount charged at booking time.
- Updating an event's ticket price affects only subsequent bookings.
