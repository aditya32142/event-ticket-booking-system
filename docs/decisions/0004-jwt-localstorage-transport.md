# ADR 0004: JWT Bearer Transport and LocalStorage Persistence (D-08)

- **Status:** Accepted
- **Date:** 2026-12-11

## Context

The React SPA and Express REST API are designed to deploy on separate origins (e.g., Vercel frontend and Render backend) without cross-site cookie SameSite issues, while maintaining clean `Authorization: Bearer <token>` semantics.

## Decision

Issue stateless HS256 JWT tokens on `POST /api/auth/login` with a 24-hour expiration, store `{ token, user }` in `localStorage` under a single key (`eventix_session`) on the client, attach `Authorization: Bearer <token>` on authenticated API requests, and clear the session automatically on any `401` response outside auth endpoints.

## Consequences

- Simple cross-origin deployment without CSRF cookies or sticky sessions.
- Strict Content-Security-Policy / output encoding and zero `dangerouslySetInnerHTML` are enforced to mitigate XSS risks.
