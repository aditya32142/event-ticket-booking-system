# Eventix — Event Ticket Booking System

[![Backend CI](https://github.com/aditya32142/event-ticket-booking-system/actions/workflows/backend.yml/badge.svg)](https://github.com/aditya32142/event-ticket-booking-system/actions/workflows/backend.yml)
[![Frontend CI](https://github.com/aditya32142/event-ticket-booking-system/actions/workflows/frontend.yml/badge.svg)](https://github.com/aditya32142/event-ticket-booking-system/actions/workflows/frontend.yml)

A full-stack, concurrency-safe event discovery and ticket booking platform built with strict **Test-Driven Development (RED → GREEN → REFACTOR)**, atomic PostgreSQL seat reservation, and a responsive React + TypeScript UI.

---

## Live Deployment

| Service | Platform | Live URL |
| :--- | :--- | :--- |
| **Frontend Web App** | Vercel | https://geteventix.vercel.app/ |
| **Backend REST API** | Render | https://event-ticket-booking-api-oa92.onrender.com/api |
| **API Health & DB Readiness** | Render + Neon PostgreSQL | https://event-ticket-booking-api-oa92.onrender.com/api/health/ready |

> **Cold-Start Note:** The backend runs on Render's free tier and Neon serverless PostgreSQL; after periods of inactivity, the first request may take 30–50 seconds to wake up (the frontend keeps the page layout visible with a subtle loading/connecting indicator while automatically retrying).

## Reviewer Quick Tour

- **Specification & Traceability:** [docs/MASTER_PLAN.md.md](docs/MASTER_PLAN.md.md)
- **Architecture Decision Records:** [docs/decisions/](docs/decisions/)
- **Automated Test & Coverage Report:** [docs/test-report/REPORT.md](docs/test-report/REPORT.md)
- **AI Compliance Log & Raw Transcripts:** [docs/ai-log.md](docs/ai-log.md) and [prompts/](prompts/)
- **UI Design References:** [docs/design/](docs/design/)
- **Deployment Configs:** [render.yaml](render.yaml) (Backend Web Service) and [frontend/vercel.json](frontend/vercel.json) (Vercel SPA Rewrites)

---

## Project Overview

Eventix enables:
- **Customers** to register/sign in, browse upcoming events, filter by category/name/venue/date/price, inspect real-time availability, book 1 or more tickets atomically, view booking history newest-first, and cancel confirmed bookings before an event starts.
- **Administrators** to manage the event catalog (`POST`, `PUT`, `DELETE`, `POST /add-seats`) with strict business invariants preventing negative seat inventory, accidental capacity overwrites during metadata edits, or deleting events that already have bookings.

### Key Engineering Decisions

1. **Atomic Seat Reservation ([ADR 0001](docs/decisions/0001-atomic-seat-reservation.md)):** Ticket booking executes a single conditional `UPDATE ... WHERE seats_available >= $tickets AND date_time > $now RETURNING ...` inside a PostgreSQL transaction, eliminating read-check-write overselling races.
2. **Immutable Price Snapshot ([ADR 0002](docs/decisions/0002-booking-price-snapshot.md)):** `bookings.unit_price` and `bookings.total_price` (computed via integer-cent math) are persisted at purchase time so later admin price updates do not alter past receipts.
3. **Immutable Seats on Event Update ([ADR 0003](docs/decisions/0003-immutable-seats-on-update.md)):** `PUT /api/events/:id` updates event metadata only; capacity additions must go exclusively through `POST /api/events/:id/add-seats`.
4. **Stateless Bearer JWT ([ADR 0004](docs/decisions/0004-jwt-localstorage-transport.md) & [ADR 0005](docs/decisions/0005-role-in-token.md)):** HS256 JWT tokens carry `{ sub, role }` (`24h` TTL) with `Authorization: Bearer <token>` transport and server-side RBAC on every protected route.

---

## Screenshots

### Customer Application

| Public Homepage & Hero Carousel | Browse by Category & Upcoming Showcase |
| :---: | :---: |
| ![Public Homepage Hero Carousel](screenshots/01-public-homepage-hero.jpg) | ![Browse by Category & Upcoming Showcase](screenshots/02-browse-categories-showcase.jpg) |

### Customer Portal

| Customer Dashboard | Explore Upcoming Events & Filters |
| :---: | :---: |
| ![Customer Dashboard](screenshots/03-customer-dashboard.jpg) | ![Explore Upcoming Events & Filters](screenshots/04-explore-events.jpg) |

| My Account & Profile |
| :---: |
| ![My Account & Profile](screenshots/06-my-account.jpg) |

### Booking System

| Interactive Seat Selection & Multi-Tier Pricing | My Bookings, QR Passes & PDF Tickets |
| :---: | :---: |
| ![Interactive Seat Selection](screenshots/10-interactive-seat-selection.jpg) | ![My Bookings](screenshots/05-my-bookings.jpg) |

### Admin Portal

| Admin Dashboard & Revenue Metrics | Admin Event Management Console |
| :---: | :---: |
| ![Admin Dashboard](screenshots/07-admin-dashboard.jpg) | ![Admin Event Management](screenshots/08-admin-event-management.jpg) |

| Admin Ticket / QR Check-In Verification |
| :---: |
| ![Admin QR Verification](screenshots/09-admin-qr-verification.jpg) |

---

## Tech Stack & Architecture

- **Backend:** Node.js 24, TypeScript (`strict`), Express 5, Prisma 7 (`@prisma/adapter-pg` + `pg.Pool` with `max: 25`, `15s` timeout), PostgreSQL 16 (with SQL `CHECK` constraints `DBC-01`–`DBC-07`), Zod, `bcryptjs`, `jsonwebtoken`, Helmet, CORS, Pino, Vitest + Supertest.
- **Frontend:** React 19, TypeScript (`strict`), Vite 7, Tailwind CSS 4, React Router v7, TanStack Query v5, Radix Dialog, Vitest + React Testing Library + `user-event` + MSW v2.

```mermaid
flowchart LR
  SPA["React 19 SPA (Vite + Tailwind + TanStack Query)"] -->|"HTTPS JSON + Bearer JWT"| API["Express 5 REST API (Zod + RBAC Middleware)"]
  API -->|"Domain Services + Atomic SQL"| PRISMA["Prisma 7 + pg.Pool (max 25)"]
  PRISMA -->|"Transactions + CHECK Constraints"| PG["PostgreSQL 16"]
```

---

## Local Setup (5 Commands)

Prerequisites: **Node.js 24**, **Docker Desktop** (for PostgreSQL 16).

```bash
# 1. Start PostgreSQL 16 container
docker compose up -d

# 2. Install backend dependencies, generate Prisma client, apply migrations, and seed demo data
cd backend && npm ci && npx prisma generate && npx prisma migrate deploy && npm run seed

# 3. Start backend dev server (http://localhost:3000)
npm run dev

# 4. In a new terminal, install frontend dependencies and start Vite dev server (http://localhost:5173)
cd frontend && npm ci && npm run dev

# 5. Run full test + coverage verification from repository root
node scripts/generate-test-report.mjs
```

### Demo & Seeded Accounts

#### 1. Quick Demo Access (One-Click on Login & Signup)
Click the **Customer** or **Admin** button under *Quick Demo Access* on `/login` or `/register` (passwordless demo accounts):

| Role | Email | Login Method |
| :--- | :--- | :--- |
| **Admin** | `demo.admin@eventix.app` | Click **Admin** button |
| **Customer** | `demo.customer@eventix.app` | Click **Customer** button |

#### 2. Seeded Email & Password Accounts (`backend/prisma/seed.ts`)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@eventbooking.local` | `AdminPassword123!` |
| **Customer** | `asha@example.com` | `UserPassword123!` |
| **Customer** | `ben@example.com` | `UserPassword123!` |

> **Evaluation / Production Safety Note:** `POST /api/auth/demo` is intentionally enabled on this assessment deployment so evaluators can sign in with one click using the **Customer** or **Admin** buttons. In a non-evaluation production environment, this passwordless demo endpoint should be disabled or gated behind an explicit environment flag.

> **Note:** Configure `backend/.env` from `backend/.env.example` (if port `5432` is already in use locally, set `POSTGRES_PORT=5434` in your local gitignored `.env`).

---

## API Endpoints Summary

| Method & Path | Access | Description |
| :--- | :--- | :--- |
| `GET /api/health` | Public | Liveness probe (`{ status: "ok", timestamp }`) |
| `GET /api/health/ready` | Public | Database connectivity readiness probe (`SELECT 1`) |
| `POST /api/auth/register` | Public | Register a new customer (`role` hardcoded to `user`) |
| `POST /api/auth/login` | Public | Authenticate credentials and issue signed HS256 JWT |
| `POST /api/auth/demo` | Public | Passwordless one-click evaluation sign-in (`user` or `admin`) |
| `POST /api/auth/google` | Public | Verify Google ID token (`login` / `register` context-aware) and issue JWT |
| `POST /api/auth/forgot-password` | Public | Request time-limited password reset token |
| `POST /api/auth/reset-password` | Public | Reset password with valid reset token |
| `GET /api/auth/me` | Authenticated | Fetch current user profile |
| `PATCH /api/auth/profile` | Authenticated | Update optional `username` and `avatarUrl` |
| `GET /api/categories` | Public | List active event categories with event counts |
| `GET /api/categories/admin` | Admin | List all categories (active & inactive) |
| `POST /api/categories` | Admin | Create a dynamic event category |
| `PUT /api/categories/:id` | Admin | Update category name, description, or artwork |
| `PATCH /api/categories/:id/toggle` | Admin | Activate or deactivate a category |
| `DELETE /api/categories/:id` | Admin | Delete an unused category (or safely reassign events) |
| `POST /api/categories/upload-image` | Admin | Upload category artwork to Cloudinary (with safe fallback) |
| `GET /api/events` | Authenticated | List upcoming unstarted events sorted soonest-first |
| `GET /api/events/search` | Authenticated | Filter events by name, venue, category, date range, and price range |
| `POST /api/events` | Admin | Create an event with unique `code` and initial seats |
| `POST /api/events/upload-image` | Admin | Upload event banner image to Cloudinary (with safe fallback) |
| `PUT /api/events/:id` | Admin | Update event metadata (`seatsAvailable` / `totalSeats` disallowed for assigned seating) |
| `DELETE /api/events/:id` | Admin | Delete an event; blocks `CONFIRMED` bookings (`409 EVENT_HAS_BOOKINGS`), requires `?confirmCancelledCleanup=true` for `CANCELLED`-only history (`409 EVENT_HAS_CANCELLED_BOOKINGS`) |
| `POST /api/events/:id/add-seats` | Admin | Atomically add seats (`+N` to `seatsAvailable` and `totalSeats`) |
| `GET /api/events/:id/seats` | Authenticated | Get interactive seat map, categories, and availability |
| `PUT /api/events/:id/seat-layout` | Admin | Configure assigned-seating rows, categories, and tier pricing |
| `PATCH /api/events/:id/seats/status` | Admin | Block or unblock individual seats |
| `POST /api/events/:id/follow` | Authenticated | Follow an event for updates |
| `DELETE /api/events/:id/follow` | Authenticated | Unfollow an event |
| `POST /api/events/:id/book` | Authenticated | Atomically book GA tickets or assigned seats (`409 SOLD_OUT` / `INSUFFICIENT_SEATS` / `EVENT_STARTED`) |
| `GET /api/bookings/me` | Authenticated | List signed-in user's bookings newest-first with server-computed `canCancel` |
| `GET /api/bookings/pass/:ticketCode` | Public | Fetch public QR pass verification details by ticket code |
| `GET /api/bookings/:id/ticket.pdf` | Authenticated (Owner) | Download PDF event pass with embedded event banner & QR code |
| `POST /api/bookings/:id/cancel` | Authenticated (Owner) | Cancel confirmed booking before event start and restore seats atomically |
| `POST /api/bookings/validate-ticket` | Admin | Validate & check in attendee QR ticket (`ETX-...`) |
| `GET /api/admin/overview` | Admin | Platform metrics (events, bookings, customers, confirmed revenue) |
| `GET /api/admin/bookings` | Admin | List all platform bookings for admin management |
| `GET /api/admin/customers` | Admin | List registered customers and booking activity |

---

## Business Rules & Concurrency Safety

- **No Overselling (`CON-09`):** Tested against real PostgreSQL with **100 concurrent buyers** simultaneously calling `POST /api/events/:id/book` for an event with **1 seat remaining**. Exactly **1 buyer receives `201 Created`**, **99 buyers receive `409 Conflict` (`SOLD_OUT`)**, and **0 requests fail with `500`**.
- **Database Defense-in-Depth (`DBC-01`–`DBC-07`):** PostgreSQL table-level `CHECK` constraints enforce non-negative price, non-negative `seats_available`, `total_seats >= seats_available`, positive booking `tickets`, and valid cancellation timestamps even for raw SQL writes.
- **Database Invariants (`I1`–`I5`):** Every concurrency test verifies `seatsAvailable >= 0`, `seatsAvailable + confirmedBooked == totalSeats`, zero overbooked events, accurate cancellation totals, and price snapshot integrity.
- **Substring Search Escaping:** `GET /api/events/search` uses parameterized PostgreSQL `POSITION(LOWER($term) IN LOWER(col)) > 0` so `%` and `_` are treated as literal characters.

---

## Test Report & Coverage Summary

Latest verified test runs:

| Suite | Test Files | Tests Passed | Statements | Branches | Functions | Lines |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Backend (`backend/`) — Unit + Full PostgreSQL Integration Matrix** | 32 suites (16 unit passed locally; 16 integration suites run in GitHub Actions PostgreSQL 16 CI) | 54 unit passed locally + integration suites | ≥85% CI threshold | — | — | ≥90% service/domain CI threshold |
| **Frontend (`frontend/`) — Vitest + MSW (`v5.1.2`)** | 15 passed (15) | 60 passed (60) | 71.9% | 68.13% | 66.97% | 73.12% |

Previous full local PostgreSQL 16 baseline (`137 passed` across `28` files) is recorded in [docs/test-report/REPORT.md](docs/test-report/REPORT.md).

> **TDD Git History Note:** This repository preserves explicit `RED → GREEN → REFACTOR` commit pairs on `main`. Intentional `RED` commits add failing tests first and therefore show red CI checks by design before the immediately following `GREEN` commit turns CI green.

---

## My AI Usage

I used AI coding assistants collaboratively throughout the planning and TDD implementation of this project while maintaining strict human ownership over requirements verification, architectural decisions, and test/database validation:

- **Tools Used:**
  - **Claude** (`S-0 & S-1`): Architectural exploration, edge-case discovery, requirement traceability mapping, and drafting `docs/MASTER_PLAN.md.md`.
  - **Gemini (Antigravity coding assistant)** (`S-2`): Repository setup, Prisma 7 schema & SQL constraint migration, `RED → GREEN → REFACTOR` implementation across backend slices (`S0`–`S10`) and frontend modules (`P4-1`–`P4-5`), CI workflows, ADRs, and documentation.
- **Verification Discipline:**
  - Every backend and frontend slice followed `RED → GREEN → REFACTOR`, running failing tests first and recording failure output in commit messages before implementing production code.
  - All backend business rules, database `CHECK` constraints, and 100-buyer race-condition guarantees (`CON-09`) were executed and verified directly against a real PostgreSQL 16 instance.
  - TypeScript strict mode (`tsc --noEmit`), ESLint, test inventory integrity (`scripts/check-test-inventory.mjs`), and production Vite builds were run and verified after implementation changes.
- **Prompt & Session History:**
  - Unedited AI session logs are maintained in [prompts/](prompts/) alongside the session index in [docs/ai-log.md](docs/ai-log.md). AI-assisted commits carry explicit `Co-authored-by:` trailers.

---

## Deliberately Out of Scope (v1)

- Third-party payment gateway integration & refunds
- Automated waitlists or seat-hold timers
- Multi-currency localization (prices formatted in `₹` / INR numeric format)

---

## Deployment Notes (Render + Neon + Vercel)

- **PostgreSQL:** Provision a Neon PostgreSQL database and obtain its pooled connection string (`DATABASE_URL`) and direct migration string (`DIRECT_URL`).
- **Backend (Render):** Use the included [render.yaml](render.yaml) Blueprint (`rootDir: backend`), set `DATABASE_URL`, `DIRECT_URL`, and `CORS_ORIGIN` (`https://<your-vercel-domain>`), and verify `/api/health/ready`.
  - **Optional Google Sign-In:** Set `GOOGLE_CLIENT_ID` on Render (and optionally `VITE_GOOGLE_CLIENT_ID` on Vercel, though the frontend also fetches `GET /api/auth/config` automatically).
  - **Optional Forgot/Reset Password Emails:** Set `FRONTEND_URL` (`https://geteventix.vercel.app`), `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, and `EMAIL_FROM` on Render.
- **Frontend (Vercel):** Import the repository with `Root Directory: frontend`, set `VITE_API_BASE_URL=https://<your-render-service>.onrender.com/api`, and deploy ([frontend/vercel.json](frontend/vercel.json) handles client-side route fallback).
