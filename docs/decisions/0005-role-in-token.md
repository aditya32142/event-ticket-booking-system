# ADR 0005: Embed Authoritative Role Claims in Signed JWT (D-09)

- **Status:** Accepted
- **Date:** 2026-12-11

## Context

Role-based authorization middleware (`authorize('admin')`) runs on protected routes. Carrying `{ sub, role }` inside the signed HS256 JWT avoids an extra database read on every request.

## Decision

Embed `{ sub, role }` in the JWT payload on login (`TokenService.sign`), validate signature and payload schema via `authenticate`, and enforce route roles via `authorize(...)` strictly on backend endpoints (never trusting client-side role checks alone).

## Consequences

- Zero extra database round-trip per authenticated request.
- Changing a user's role takes effect on their next login (no runtime role-promotion endpoint exists in v1, so privilege drift is not a factor).
