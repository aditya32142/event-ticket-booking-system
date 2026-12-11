# Incubyte Assessment: Event Ticket Booking System, Technical Planning Document

Dec 11, 2026 · @Adi

## 1. Executive summary

This plan finishes every mandatory requirement first, proves test-driven development through the commit history, and treats AI-usage compliance as a pass/fail gate rather than paperwork.

**What we are building.** A full-stack Event Ticket Booking System: an Express and PostgreSQL REST API with JWT authentication and user/admin roles, plus a React single-page app where users browse, search, book and cancel tickets and admins manage events and seats. The Incubyte PDF is the only specification. Nothing mandatory is added or dropped, and every place where the PDF is silent is listed in Section 2 for approval.

### Where the selection risk sits

This is an inference from the PDF, not an official rubric. The PDF names three immediate-rejection triggers: summarised or edited AI history, a reused or adapted repository, and copied code. With roughly 1,500 to 2,000 applicants for 5 to 10 places (your estimate), any one of these removes a submission before anyone reads its quality. So the plan ranks work in tiers.

| Tier | What it covers | Why it ranks here | Where in this plan |
| --- | --- | --- | --- |
| 0. Compliance gates | Fresh repo, first commit after receipt, AI co-author trailers, "My AI Usage" section, unedited `prompts/` folder | The PDF attaches rejection language to these | Sections 10, 11 |
| 1. Mandatory behaviour | All 11 endpoints, 5 business rules, every frontend item | Missing or wrong behaviour is the easiest thing to spot | Sections 2, 6, 7 |
| 2. Craft evidence | Red-green-refactor history, layered SOLID code, coverage, test report | The PDF's process section asks for exactly this | Sections 8, 10 |
| 3. Differentiators | Concurrency tests, seat-conservation invariant, CI badge, one-command setup, seeded demo data, short decision records | Cheap to build, visible within five minutes of opening the repo | Sections 7, 8, 10 |
| 4. Brownie | Live deployment | Marked optional in the PDF | Section 12 |

Incubyte's public job posts describe extreme-programming habits such as pair programming, continuous delivery and test-first development, and describe AI as a co-creator in the craft ([Software Craftsperson II posting](https://jobgether.com/offer/6a7097f0e9f5b78658646f84-software-craftsperson-java-angular--ii), [Python/AI posting](https://jobgether.com/offer/6a34a9c063c956434a7e3f4e-software-craftsperson-python-ai---ii)). A repository whose history reads like that practice is the strongest signal you can send.

### Time budget

It is Friday 11 December, about 11:15 IST. The deadline is Sunday 13 December, 22:00 IST, roughly 59 hours away. After sleep and meals, about 35 hours are usable. The plan freezes features on Sunday at 12:00 and submits by Sunday 18:00, which leaves four hours of buffer for the things that always go wrong late.

### Decisions to approve before coding

1. Admins are created by a seed script, never through registration.
2. Seats are reserved with one atomic conditional `UPDATE` inside a database transaction, not with application-level checks.
3. Each booking stores the unit price at booking time as well as the total.
4. Seat counts change only through book, cancel and add-seats; the event update endpoint cannot touch them. A `totalSeats` column supports an integrity invariant.
5. An event that has any booking cannot be deleted.
6. Unit tests use fakes; integration and concurrency tests use a real PostgreSQL database.
7. The JWT travels in the `Authorization` header and is kept in `localStorage`.

The full list, with alternatives, is in Section 15.

### What this plan does not promise

No plan guarantees selection. This one maximises the factors you control: correctness, compliance and evidence of craft.

## 2. Requirements traceability matrix

The PDF contains 53 mandatory requirements, one optional item, and 18 places where it is silent; each mandatory requirement below has an owner, its dependencies and the tests or checks that prove it. Test IDs (such as `BK-06`) refer to the matrix in Section 8.

Three labels are used throughout the document. **Mandatory** comes from the PDF. **Recommended** is an engineering practice we add on our own judgement. **Optional** is either marked optional in the PDF or a stretch idea we may skip.

### 2.1 Mandatory: backend

| ID | Requirement (from the PDF) | Responsibility | Depends on | Verified by |
| --- | --- | --- | --- | --- |
| BE-01 | RESTful API in Node.js/TypeScript with Express | `backend/` Express app, one router per resource | None | Every integration test; README run steps |
| BE-02 | `POST /api/auth/register` | Auth module | DB-01, password hashing | AUTH-01 to AUTH-09 |
| BE-03 | `POST /api/auth/login` | Auth module, token service | BE-02 | AUTH-10 to AUTH-14 |
| BE-04 | `POST /api/events`, admin only | Events module | BE-03, AU-03 | EVT-01 to EVT-10, AUTHZ-06 |
| BE-05 | `GET /api/events`: all upcoming events | Events module | DB-02 | EVT-11 to EVT-14 |
| BE-06 | `GET /api/events/search` by name, venue, category, date range or price range | Events module, filter builder | BE-05 | SRCH-01 to SRCH-15 |
| BE-07 | `PUT /api/events/:id`, admin only | Events module | BE-04 | EVT-15 to EVT-19 |
| BE-08 | `DELETE /api/events/:id`, admin only | Events module | BE-04, DB-03 | EVT-20 to EVT-22 |
| BE-09 | `POST /api/events/:id/book` with `{ "tickets": n }`; seats available fall by n | Bookings module, transaction | BE-04, BR-02 to BR-04 | BK-01 to BK-17, CON-01, CON-02 |
| BE-10 | `POST /api/events/:id/add-seats` with `{ "seats": n }`, admin only | Events module | BE-04 | EVT-23 to EVT-27, CON-04 |
| BE-11 | `GET /api/bookings/me`: the logged-in user's bookings | Bookings module | BE-09 | MB-01 to MB-08 |
| BE-12 | `POST /api/bookings/:id/cancel`, only by the user who made it | Bookings module | BE-09 | CAN-01 to CAN-12 |

### 2.2 Mandatory: frontend

| ID | Requirement (from the PDF) | Responsibility | Depends on | Verified by |
| --- | --- | --- | --- | --- |
| FE-01 | Single-page app using HTML5, CSS3, Tailwind and React | `frontend/` Vite app | None | Production build; code review |
| FE-02 | Registration and login forms | Auth feature | BE-02, BE-03 | UI-01 to UI-05 |
| FE-03 | Dashboard showing all upcoming events | Events feature | BE-05 | UI-06 |
| FE-04 | Search and filter events | Events feature | BE-06 | UI-07 |
| FE-05 | "Book" button per event with a ticket-count choice; disabled when sold out or started | Booking dialog | BE-09 | UI-08 to UI-13 |
| FE-06 | "My Bookings" page with a "Cancel" button only on bookings that can still be cancelled | Bookings feature | BE-11, BE-12 | UI-14 to UI-16 |
| FE-07 | Admin UI to add, update and delete events and to add seats | Admin feature | BE-04, BE-07, BE-08, BE-10 | UI-17 to UI-21 |
| FE-08 | Visually appealing, responsive, great user experience | Tailwind design tokens, shared components | FE-01 | Manual checks at 375, 768 and 1280 px; screenshots in README |

### 2.3 Mandatory: database

| ID | Requirement (from the PDF) | Responsibility | Depends on | Verified by |
| --- | --- | --- | --- | --- |
| DB-01 | Real database; an in-memory database is not sufficient | PostgreSQL through Prisma (Neon in production, Docker locally) | None | DBC-05; the deployed app itself |
| DB-02 | Event has unique ID, event code, name, venue, category, date and time, ticket price, seats available | `events` table | DB-01 | EVT-01, DBC-03 |
| DB-03 | Booking stores user, event, tickets, total price, booking date and time, status (confirmed or cancelled) | `bookings` table | DB-02 | BK-01 to BK-03, DBC-02 |
| DB-04 | No two events share an event code | Unique index on normalised code | DB-02 | EVT-02 to EVT-04, DBC-03 |

### 2.4 Mandatory: authentication and authorization

| ID | Requirement (from the PDF) | Responsibility | Depends on | Verified by |
| --- | --- | --- | --- | --- |
| AU-01 | Token-based authentication (such as JWT) secures certain endpoints | Token service, `authenticate` middleware | BE-03 | AUTH-14, AUTHZ-01 to AUTHZ-05 |
| AU-02 | Events and Bookings endpoints are protected (the PDF's own section headings) | `authenticate` on every route except register and login | AU-01 | AUTHZ-01, run against all nine protected routes |
| AU-03 | Add event, update event, delete event and add seats are admin only | `authorize("ADMIN")` middleware | AU-01 | AUTHZ-06, AUTHZ-07, AUTHZ-09 |
| AU-04 | Only the user who made a booking can cancel it | Ownership check in the booking service | AU-01 | CAN-03, CAN-04 |
| AU-05 | Event add, update and delete forms are for admin users | Route guard, role-aware navigation | AU-01 | UI-17 |

### 2.5 Mandatory: business rules

| ID | Requirement (from the PDF) | Responsibility | Depends on | Verified by |
| --- | --- | --- | --- | --- |
| BR-01 | Event codes are unique; adding or updating with an existing code is rejected with a clear error | Event service plus unique index | DB-04 | EVT-02 to EVT-04, EVT-17 |
| BR-02 | Ticket count is a whole number, at least 1, at most the seats available; invalid requests are rejected clearly and seats do not change (including under 100-request concurrency for 1 remaining seat) | Booking service validation, conditional update | BE-09 | BK-04 to BK-09, CON-01, CON-09 |
| BR-03 | An event whose date and time have passed cannot be booked | Booking service with an injected clock | BE-09 | BK-10 to BK-12 |
| BR-04 | Every booking records user, event, tickets, total price (price at booking time times tickets), booking time and status | Booking service, money helper | DB-03 | BK-01 to BK-03, EVT-19 |
| BR-05 | Cancellation is allowed only before the event starts | Cancellation policy function | BE-12 | CAN-05, CAN-06 |
| BR-06 | Cancelling marks the booking cancelled and returns its tickets to seats available | Booking service transaction | BE-12 | CAN-01, CAN-09 to CAN-11 |
| BR-07 | A booking cannot be cancelled twice | Conditional update on status | BE-12 | CAN-02, CON-03 |

### 2.6 Mandatory: testing and code quality

| ID | Requirement (from the PDF) | Responsibility | Depends on | Verified by |
| --- | --- | --- | --- | --- |
| TS-01 | Write tests before the implementation | You, using the workflow in Section 8 | None | Git history: a test commit precedes each implementation commit |
| TS-02 | A clear red-green-refactor pattern in the commit history, especially for backend logic | Commit workflow in Section 10 | TS-01 | `git log --reverse` shows tagged RED, GREEN and REFACTOR commits |
| TS-03 | High coverage with meaningful test cases | Vitest with v8 coverage, thresholds enforced in CI | TS-01 | Coverage summary in the test report |
| TS-04 | A test report showing the suite's results (a README deliverable) | Report generated from real runs, then committed | TS-03 | README section; CI artifact |
| CC-01 | Clean, readable, maintainable code following SOLID | Controller-service-repository layers, dependency injection | None | Review checklist in Section 15 |
| CC-02 | Meaningful comments and clear naming | All source files | None | Linting; review checklist |

### 2.7 Mandatory: Git and version control

| ID | Requirement (from the PDF) | Responsibility | Depends on | Verified by |
| --- | --- | --- | --- | --- |
| GT-01 | Use Git; commit often with clear messages that narrate the journey | Commit discipline | None | `git log` review |
| GT-02 | New repository; first commit dated after you received the assessment; no reuse of an earlier Incubyte kata such as Sweet Shop or Car Dealership | Repository creation | You confirm the receipt time | First-commit timestamp against the assessment email |
| GT-03 | No code copied from other repositories or developers | Own work with AI assistance | None | Self-audit before submission |
| GT-04 | Everything committed, because a bundle contains only committed work | Final step | All | Clean `git status`; `git bundle verify` reports the bundle is okay |

### 2.8 Mandatory: AI usage

| ID | Requirement (from the PDF) | Responsibility | Depends on | Verified by |
| --- | --- | --- | --- | --- |
| AI-01 | Add the AI as co-author on every commit where an AI tool was used | Commit template and a per-commit check | GT-01 | Audit of commit bodies before submission |
| AI-02 | README section titled "My AI Usage": which tools, how they were used, your reflection on the impact | README | AI-04 | Manual check against the PDF's wording |
| AI-03 | Be ready to discuss AI usage in detail at the interview | You | AI-02 | Preparation notes drawn from the AI log |
| AI-04 | Complete AI chat history in `prompts/` at the repository root, exactly as the tool exports or saves it (or public share links), every session, never summarised, edited or converted; credentials, personal information and local file paths may be redacted; if a tool cannot export, paste a complete copy and name the tool | `prompts/` folder, session log | AI tool sessions | Spot check of each file against its source; Section 11 |

### 2.9 Mandatory: submission deliverables

| ID | Requirement (from the PDF) | Responsibility | Depends on | Verified by |
| --- | --- | --- | --- | --- |
| DL-01 | A public GitHub link, or a git bundle made with `git bundle create <your-full-name>.bundle --all` and checked with `git bundle verify` | Submission step | All work committed | Verify output says the bundle is okay; link opens in a private window |
| DL-02 | README with a project explanation, local setup for backend and frontend, screenshots, "My AI Usage" and a test report | README | All features done | Clean-clone walkthrough (Section 13) |
| DL-03 | Submit through the route named in the assessment email | You | DL-01 | Confirmation screen or email |

### 2.10 Optional

| ID | Item | Responsibility | Depends on | Verified by |
| --- | --- | --- | --- | --- |
| OP-01 | A link to the deployed live application (brownie points) | Vercel, Render and Neon (Section 12) | All mandatory work done | Production smoke tests |

### 2.11 Recommended practices (added by us, not in the PDF)

| ID | Practice | Why | Cost | Priority |
| --- | --- | --- | --- | --- |
| RC-01 | GitHub Actions CI for backend and frontend | Shows tests running on every push; gives a status badge | 45 min | High |
| RC-02 | `docker-compose.yml` for PostgreSQL, `.env.example`, seed script | A reviewer can run everything in five commands | 45 min | High |
| RC-03 | Concurrency tests and a seat-conservation invariant | Proves the overselling defence, the hardest part of the kata | 2 h, inside booking work | High |
| RC-04 | Five short decision records in `docs/decisions/` | Shows the reasoning behind each trade-off | 40 min in total | Medium |
| RC-05 | Seeded demo data: demo accounts plus sold-out, started and normal events | Every UI state is visible within 30 seconds | 30 min | High |
| RC-06 | Zod validation, Helmet, strict CORS allowlist | Standard hygiene at low cost | 1 h, inside API work | High |
| RC-07 | Structured logging with request IDs | Debuggability in production | 30 min | Medium |
| RC-08 | Commit-message template with a trailer placeholder | Prevents a forgotten AI trailer | 10 min | High |
| RC-09 | Liveness and readiness endpoints | Render health checks; keep-alive pings that never touch the database | 20 min | High |
| RC-10 | README "reviewer quick tour" | Points the reviewer at your strongest evidence in two minutes | 30 min | High |
| RC-11 | Rate limit on login and register | Basic abuse protection | 20 min | Low |

### 2.12 Optional stretch ideas (excluded unless Sunday morning has slack)

Pagination, dark mode, Playwright end-to-end tests, Swagger UI, calendar (.ics) export, refresh tokens, email verification, payments and seat maps. None of them touches a mandatory item, and the README should list them under "deliberately out of scope" so the omission reads as judgement, not oversight.

### 2.13 Ambiguities: where the PDF is silent

Each row proposes a resolution so work can start; rows marked "Yes" need your senior engineer's approval first.

| ID | Where the PDF is silent | Proposed resolution | Approval |
| --- | --- | --- | --- |
| Q-01 | How an admin account comes to exist; registration has no role field | A seed script creates the admin from environment variables. Register always creates a user and rejects any `role` field. | Yes |
| Q-02 | Whether event listing is public | Follow the PDF headings "Events (Protected)" and "Bookings (Protected)": every route except register and login needs a token. | Yes |
| Q-03 | Meaning of "upcoming" versus a Book button disabled when "already started" | The list returns events after now. Search without date filters also returns only upcoming events; with `dateFrom` or `dateTo` it returns every match, including past events. The UI disables Book for started events. | Yes |
| Q-04 | A screen for event details, but no `GET /api/events/:id` | Details open as a dialog built from list data. No endpoint is added. | Yes |
| Q-05 | What `PUT /api/events/:id` may change | Full replace of code, name, venue, category, date and time, price. Seats change only through book, cancel and add-seats; a seats field in the body gets a 400. | Yes |
| Q-06 | Deleting an event that has bookings | Blocked with a 409; the foreign key is `RESTRICT`. | Yes |
| Q-07 | Whether categories are a closed list | Closed enum of the four examples: concert, conference, sports, theatre. | Yes |
| Q-08 | Whether an event may be created with a past date | Allowed, because the PDF only forbids booking one. The seed includes a started event so the disabled state is demonstrable. | Yes |
| Q-09 | Event code format | Trimmed, uppercased, 3 to 20 characters of letters, digits and hyphens; unique after normalisation. | Yes |
| Q-10 | Currency, decimals and zero price | Decimal(10,2), zero allowed, shown in INR with Indian number formatting; no currency column. | Yes |
| Q-11 | Registration fields and auto-login | Name, email, password. Register does not log in; the frontend then calls login. | No |
| Q-12 | HTTP status codes | 400 malformed input, 401 not authenticated, 403 wrong role or not the owner, 404 not found, 409 rule conflicts (sold out, too many tickets, started, duplicate code, already cancelled). | Yes |
| Q-13 | Search parameter names and matching | `name`, `venue` (case-insensitive contains), `category` (exact), `dateFrom`, `dateTo`, `minPrice`, `maxPrice`; bounds inclusive; filters combine with AND. | No |
| Q-14 | A cap on tickets per booking | None beyond seats available; the PDF names no cap. | No |
| Q-15 | Where the GitHub link is submitted, and when the assessment was received | Check the assessment email. The PDF copy shows a placeholder upload link. Confirm the receipt timestamp before the first commit. | You |
| Q-16 | Exact co-author address and the "two empty lines" | Follow the PDF example with each tool's real name; keep two blank lines (harmless to Git). | Yes |
| Q-17 | Pagination | None; the PDF does not ask for it. | No |
| Q-18 | Time zones | Store UTC; the browser shows local time with the zone label. | No |

## 3. Technology stack justification

The selected stack meets every technology rule in the PDF unchanged; the plan adds only small supporting libraries, each with a concrete reason. The PDF allows Node.js/TypeScript with Express, accepts PostgreSQL as the database, and requires HTML5, CSS3, Tailwind and React on the frontend. TypeScript is not forbidden anywhere.

| Layer | Choice | Why it fits | Added support libraries and reason |
| --- | --- | --- | --- |
| Frontend | React, TypeScript, HTML5, CSS3, Tailwind CSS | Mandated by the PDF; TypeScript types the API contract | Vite as build tool (fast, standard for React); React Router for pages; TanStack Query for server state, loading and error handling; Radix Dialog for accessible modals that work in the jsdom test environment |
| Backend | Node.js, TypeScript, Express, REST, JWT | Allowed by the PDF; Express 5 forwards rejected async handlers to the error middleware | Zod for request validation (one schema gives validation and types); `jsonwebtoken` for tokens; `bcryptjs` for password hashing (pure JavaScript, no native build step on Render's free tier); Helmet and `cors` for hardening; `pino` for structured logs |
| Database | PostgreSQL with Prisma | A relational database with real transactions suits seat counting; Prisma gives typed queries and migrations | Raw SQL only inside migrations, to add `CHECK` constraints Prisma cannot express |
| Testing | Vitest, Supertest, React Testing Library | Selected by you; one runner for both apps | `@vitest/coverage-v8` for coverage; MSW to mock the API in frontend tests |
| Tooling | npm, ESLint, Prettier, `tsc --noEmit`, GitHub Actions, Docker Compose | Reviewers know these; Compose gives one-command local PostgreSQL | None |

### Alternatives considered and rejected

No concrete technical reason justifies changing the stack. NestJS adds ceremony you do not need in three days. MongoDB makes multi-document consistency harder than a single relational transaction. SQLite is free, but Render's free filesystem is wiped whenever the service restarts, so the data would vanish ([Render free-tier docs](https://render.com/docs/free)). Jest offers nothing Vitest lacks here.

### Repository shape

One repository with two independent packages, `backend/` and `frontend/`, each with its own `package.json` and committed lockfile. Npm workspaces are avoided on purpose: Render and Vercel both deploy from a chosen subdirectory, and independent packages keep that setting trivial. Pin the Node version with `.nvmrc` and the `engines` field so the CI runner, Render and your laptop agree.

### Known stack pitfalls to design around

These are reasons to take care, not reasons to switch tools.

1. **Prisma configuration differs between major versions.** Prisma's own guides show that releases up to 6 read `url` and `directUrl` from `schema.prisma`, while the v7 guide puts the connection URL in `prisma.config.ts` ([Prisma v7 and Neon guide](https://www.prisma.io/docs/guides/v7/integrations/neon-accelerate), [Neon's Prisma guide](https://neon.tech/docs/guides/prisma)). Pin one major version, follow that version's Neon guide, and spend 30 minutes on Friday proving that migrate and a query work against Neon.
2. **Prisma maps `DateTime` to a timestamp without time zone on PostgreSQL by default.** Declare every instant as `timestamptz` so comparisons against "now" are unambiguous.
3. **Prisma returns money as a `Decimal` object, not a JSON number.** Convert it in one response mapper, and test the conversion.
4. **Vitest runs test files in parallel by default.** Database-backed suites must run serially or share one database unsafely.
5. **jsdom does not implement the native `<dialog>` element's modal behaviour,** which is why the plan uses Radix Dialog.
6. **Neon pooled versus direct connections.** Neon's guidance is a pooled connection for the running app and a direct one for migrations; and a longer `connect_timeout` helps when the database has to wake from idle ([Neon on Prisma](https://neon.com/blog/prisma-dx-improvements)).

## 4. System architecture

The system is a modular monolith: one Express service organised into feature modules (auth, events, bookings), each split into routes, controllers, services and repositories, in front of one PostgreSQL database. Microservices, queues and caches would add failure modes without helping any mandatory requirement.

### 4.1 Architecture diagram

```mermaid
flowchart TB
  subgraph Client["Browser"]
    SPA["React SPA hosted on Vercel"]
  end
  subgraph API["Express API hosted on Render"]
    MW["Global middleware: request id, logger, Helmet, CORS, JSON body"]
    AUTHN["authenticate: verify JWT"]
    AUTHZ["authorize: role check"]
    VAL["validate: Zod on params, query, body"]
    CTRL["Controllers: HTTP in and out only"]
    SVC["Services: business rules and transactions"]
    REPO["Repositories: the only code that uses Prisma"]
    ERR["Error handler: AppError and Prisma errors to JSON"]
    MW --> AUTHN --> AUTHZ --> VAL --> CTRL --> SVC --> REPO
    CTRL -.-> ERR
    SVC -.-> ERR
  end
  DB[("PostgreSQL on Neon")]
  SPA -->|"HTTPS, JSON, Bearer token"| MW
  REPO -->|"Prisma, pooled connection"| DB
```

### 4.2 How a request travels

A booking click is the most instructive path, because it touches every layer.

1. The React component calls a TanStack Query mutation. The API client adds the `Authorization: Bearer` header.
2. Because the request carries that header and a JSON body, the browser first sends a CORS preflight. The `cors` middleware answers it for the one allowed frontend origin.
3. Global middleware assigns a request ID, starts the log line, applies Helmet headers and parses the JSON body.
4. The router matches `POST /api/events/:id/book`. `authenticate` verifies the token and attaches the user. `validate` checks that `:id` is a UUID and the body is exactly `{ tickets: integer }`.
5. The controller calls `BookingService.book` with plain values, never with Express objects.
6. The service applies the business rules inside a database transaction through repository interfaces. Prisma sends SQL over a pooled connection to Neon.
7. The service returns a domain result. The controller maps it to a JSON response with status 201.
8. On any failure the service throws a typed error. The central error handler turns it into the standard error body.
9. The SPA invalidates its event and booking queries, so the seat count and My Bookings refresh.

### 4.3 Backend layers and SOLID

| Layer | Responsibility | May depend on | Must not |
| --- | --- | --- | --- |
| Routes | Map method and path to a middleware chain and a controller | Controllers, middleware | Contain logic |
| Middleware | Cross-cutting concerns: authentication, authorization, validation, logging | Config, token service | Hold business rules |
| Controllers | Translate HTTP to service calls and results to status codes and DTOs | Services | Touch Prisma; decide business rules |
| Services | Business rules, ownership checks, transactions | Repository interfaces, `Clock`, `TransactionRunner` | Import Express; expose Prisma types |
| Repositories | All database access; accept an optional transaction handle | Prisma client | Make business decisions |
| Domain helpers | Pure functions for money, event timing, ticket validation, cancellation policy | Nothing | Perform I/O |

The SOLID mapping is deliberate and shows up in review. **Single responsibility:** each layer above. **Open/closed:** a new rule is a new schema or policy function, not an edit to a controller. **Liskov:** fake repositories in unit tests are substitutable for Prisma ones. **Interface segregation:** small per-module repository interfaces. **Dependency inversion:** services depend on interfaces; one composition root wires the real implementations.

### 4.4 Middleware order

1. Request ID, then structured request logging with secrets redacted.
2. Helmet security headers.
3. CORS allowlist from an environment variable.
4. JSON body parser with a small size limit.
5. Optional rate limit on the auth routes.
6. Routers: health, auth, events, bookings.
7. Not-found handler.
8. Central error handler, always last.

### 4.5 Authentication and authorization flow

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as Express API
  participant D as PostgreSQL
  B->>A: POST /api/auth/login with email and password
  A->>D: find user by normalised email
  D-->>A: user row with password hash
  A->>A: compare hash, sign JWT with sub, role, exp
  A-->>B: 200 with token and user
  B->>B: keep token in memory and localStorage
  B->>A: GET /api/events with Authorization Bearer token
  A->>A: verify signature and expiry, attach user
  A->>D: query upcoming events
  D-->>A: rows
  A-->>B: 200 with data
```

The token is an HS256 JWT carrying the user ID, role and expiry, signed with a secret from the environment, valid for 24 hours. Authorization has two forms: a role check (`authorize("ADMIN")`) in middleware, and an ownership check (the booking's user must equal the caller) inside the booking service, because ownership depends on data. Role-in-token means a demoted admin keeps access until expiry; that is acceptable for this scope and is flagged for review in Section 15.

### 4.6 Error-handling strategy

Every failure leaves the API in one shape: `{ "error": { "code": "EVENT_CODE_TAKEN", "message": "...", "details": [...] } }`. Services throw typed errors; only the error handler writes error responses.

| Source | HTTP status | Example code |
| --- | --- | --- |
| Zod validation failure | 400 | `VALIDATION_ERROR` with per-field `details` |
| Missing, malformed, expired or invalid token | 401 | `UNAUTHENTICATED`, `TOKEN_EXPIRED` |
| Wrong role, or not the booking's owner | 403 | `FORBIDDEN` |
| Event or booking not found | 404 | `EVENT_NOT_FOUND`, `BOOKING_NOT_FOUND` |
| Rule conflict: duplicate code or email, sold out, too many tickets, event started, already cancelled, event has bookings | 409 | `EVENT_CODE_TAKEN`, `SOLD_OUT`, `INSUFFICIENT_SEATS`, `EVENT_STARTED`, `ALREADY_CANCELLED`, `EVENT_HAS_BOOKINGS` |
| Prisma unique violation (P2002), foreign-key violation (P2003), record missing (P2025) | 409, 409, 404 | Translated in one place as a safety net behind the explicit checks |
| Anything unexpected | 500 | `INTERNAL_ERROR`, generic message plus request ID; full detail only in logs |

### 4.7 Validation strategy

Validation happens in three tiers. Zod schemas check shape and type of params, query and body at the edge, reject unknown keys (so a `role` field at registration fails), and coerce query strings. Services check rules that depend on current data: seats, time, ownership. Database constraints are the last defence: unique indexes and `CHECK` constraints. The frontend repeats only the cheap checks for fast feedback; the server stays authoritative.

### 4.8 Frontend architecture in one paragraph

A Vite-built React SPA with feature folders (auth, events, bookings, admin), a typed API client that adds the token and unwraps the error envelope, TanStack Query for server state, a small auth context for the session, and route guards for login and admin. Section 9 has the detail.

## 5. Database design

Three tables (users, events, bookings) hold all mandatory data, and three extra columns (`totalSeats`, `unitPrice`, `cancelledAt`) make correctness provable. This is a proposal for review, not the final Prisma file.

### 5.1 ER diagram

```mermaid
erDiagram
  USERS ||--o{ BOOKINGS : makes
  EVENTS ||--o{ BOOKINGS : receives
  USERS {
    uuid id PK
    string name
    string email UK
    string passwordHash
    enum role "USER or ADMIN"
    timestamptz createdAt
    timestamptz updatedAt
  }
  EVENTS {
    uuid id PK
    string code UK
    string name
    string venue
    enum category
    timestamptz dateTime
    decimal ticketPrice
    int seatsAvailable
    int totalSeats
    timestamptz createdAt
    timestamptz updatedAt
  }
  BOOKINGS {
    uuid id PK
    uuid userId FK
    uuid eventId FK
    int tickets
    decimal unitPrice
    decimal totalPrice
    enum status "CONFIRMED or CANCELLED"
    timestamptz bookedAt
    timestamptz cancelledAt
    timestamptz updatedAt
  }
```

### 5.2 Tables

**users**

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| id | uuid | Primary key | Unguessable identifiers |
| name | varchar(100) | Not null |  |
| email | varchar(255) | Not null, unique | Stored trimmed and lowercased |
| passwordHash | varchar(255) | Not null | bcrypt hash; never returned by the API |
| role | enum `Role` (USER, ADMIN) | Not null, default USER | Only a seed script creates ADMIN |
| createdAt, updatedAt | timestamptz | Not null |  |

**events**

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| id | uuid | Primary key | The PDF's "unique ID" |
| code | varchar(20) | Not null, unique | Trimmed and uppercased before storage (Q-09) |
| name | varchar(150) | Not null |  |
| venue | varchar(150) | Not null |  |
| category | enum `EventCategory` | Not null | CONCERT, CONFERENCE, SPORTS, THEATRE (Q-07) |
| dateTime | timestamptz | Not null | The event's start, stored as a UTC instant |
| ticketPrice | numeric(10,2) | Not null, `CHECK >= 0` | Current price only; bookings keep their own copy |
| seatsAvailable | integer | Not null, `CHECK >= 0` | The PDF's "number of seats available" |
| totalSeats | integer | Not null, `CHECK >= seatsAvailable` | **Additional.** Capacity; enables the conservation invariant and "x of y left" in the UI |
| createdAt, updatedAt | timestamptz | Not null |  |

**bookings**

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| id | uuid | Primary key |  |
| userId | uuid | Foreign key to users, `ON DELETE RESTRICT`, not null |  |
| eventId | uuid | Foreign key to events, `ON DELETE RESTRICT`, not null | Restrict blocks deleting an event with bookings (Q-06) |
| tickets | integer | Not null, `CHECK >= 1` |  |
| unitPrice | numeric(10,2) | Not null | **Additional.** Price per ticket at booking time |
| totalPrice | numeric(12,2) | Not null, `CHECK totalPrice = unitPrice * tickets` | The PDF's total price |
| status | enum `BookingStatus` (CONFIRMED, CANCELLED) | Not null, default CONFIRMED |  |
| bookedAt | timestamptz | Not null, default now | The PDF's "date and time of booking" |
| cancelledAt | timestamptz | Nullable; `CHECK` it is set exactly when status is CANCELLED | **Additional.** Audit trail for cancellations |
| updatedAt | timestamptz | Not null |  |

The `CHECK` constraints are not expressible in Prisma's schema language. They go into the generated migration SQL, using Prisma's "create only" migration step followed by a hand edit, and a database-level test (DBC-01 to DBC-04) proves each one fires.

### 5.3 Relationships and indexes

A user makes many bookings; an event receives many bookings; a booking belongs to exactly one of each. Both foreign keys restrict deletion so the history can never be orphaned.

| Index | Serves |
| --- | --- |
| `users(email)` unique | Login lookup; duplicate-email rule |
| `events(code)` unique | Business rule BR-01, enforced even under concurrent creates |
| `events(dateTime)` | Upcoming list, date-range search, ordering |
| `events(category)` | Category filter |
| `bookings(userId, bookedAt DESC)` | My Bookings, newest first |
| `bookings(eventId)` | Delete guard and joins |

Name and venue search uses case-insensitive "contains", which a B-tree index cannot accelerate. At kata scale (hundreds of rows) a scan is instant; a trigram index is the scaling path and is deliberately not built.

### 5.4 Booking price snapshots

The booking copies the event's price at the instant the seats are reserved. Because the reservation is a single row update that returns the row it changed, the price used is the price that was current when the seats were taken, even if an admin edits the price a millisecond later. Editing an event never rewrites an existing booking. Tests BK-02 and EVT-19 prove both directions.

### 5.5 Booking status transitions

```mermaid
stateDiagram-v2
  [*] --> CONFIRMED: booking succeeds
  CONFIRMED --> CANCELLED: owner cancels before the event starts
  CANCELLED --> [*]
```

`CANCELLED` is terminal; nothing reactivates a booking. The only legal transition is guarded by a conditional update that matches only rows still `CONFIRMED`, so a second cancel finds nothing to change.

### 5.6 The seat-conservation invariant

For every event, `totalSeats - seatsAvailable` must equal the sum of tickets across its CONFIRMED bookings. Create sets both counts equal. Booking lowers available seats and adds a confirmed booking. Cancelling raises available seats and removes a confirmed booking from the sum. Add-seats raises both counts. Event updates cannot touch seats. A test helper checks this after every concurrency test (CON-06), and the same query can audit production data.

### 5.7 Data-type decisions

| Decision | Choice | Reason |
| --- | --- | --- |
| Identifiers | UUID | Not enumerable through the URL; matches the PDF's "unique ID" |
| Money | `numeric(n,2)`, never floating point | Exact arithmetic: 19.99 times 3 must be 59.97 |
| Instants | `timestamptz`, stored in UTC | Comparing with "now" is unambiguous (see Section 3, pitfall 2) |
| Category and status | Database enums | The database rejects values the code does not know |

Columns considered and left out because the PDF does not ask for them: description, image URL, soft-delete flag, created-by.

### 5.8 Migrations and seed data

Each schema change is its own migration, committed with the test that needs it, so the history shows the schema evolving. Migrations are immutable once pushed. The seed script is idempotent and creates the demo admin, two demo users and events covering every UI state: a normal upcoming event, a sold-out event (zero seats), a started event (a past date), and a spread of categories and prices, plus a few bookings.

## 6. API specification

The API has the 11 endpoints the PDF mandates, with the paths unchanged, plus two operational health routes that are not part of the PDF and are labelled as such.

### 6.1 Conventions

- Base path `/api`. Requests and responses are JSON. Protected routes need `Authorization: Bearer <token>`.
- Success responses wrap the payload: `{ "data": ... }`. Failures use the error envelope from Section 4.6.
- Identifiers are UUIDs. Instants are ISO 8601 strings in UTC. Money is a JSON number with at most two decimals. Enums are uppercase in the database and lowercase in JSON (`concert`, `confirmed`, `admin`), converted in one mapper.
- **UserDTO:** `id`, `name`, `email`, `role`.
- **EventDTO:** `id`, `code`, `name`, `venue`, `category`, `dateTime`, `ticketPrice`, `seatsAvailable`, `totalSeats`.
- **BookingDTO:** `id`, `eventId`, `tickets`, `unitPrice`, `totalPrice`, `status`, `bookedAt`, `cancelledAt`, `canCancel`, and an `event` summary (`id`, `code`, `name`, `venue`, `category`, `dateTime`). `canCancel` comes from the same cancellation-policy function the cancel endpoint uses, so the rule lives in one place.
- Sanity bounds (adjustable): text up to 150 characters, seat counts up to 1,000,000, price up to 99,999,999.99.

### 6.2 Endpoint summary

| # | Method and route | Token | Role | Success | Source |
| --- | --- | --- | --- | --- | --- |
| 1 | `POST /api/auth/register` | No | Any | 201 | PDF |
| 2 | `POST /api/auth/login` | No | Any | 200 | PDF |
| 3 | `POST /api/events` | Yes | Admin | 201 | PDF |
| 4 | `GET /api/events` | Yes | Any | 200 | PDF |
| 5 | `GET /api/events/search` | Yes | Any | 200 | PDF |
| 6 | `PUT /api/events/:id` | Yes | Admin | 200 | PDF |
| 7 | `DELETE /api/events/:id` | Yes | Admin | 204 | PDF |
| 8 | `POST /api/events/:id/book` | Yes | Any | 201 | PDF |
| 9 | `POST /api/events/:id/add-seats` | Yes | Admin | 200 | PDF |
| 10 | `GET /api/bookings/me` | Yes | Any | 200 | PDF |
| 11 | `POST /api/bookings/:id/cancel` | Yes | Any (owner only) | 200 | PDF |
| 12 | `GET /api/health` | No | Any | 200 | Added: liveness, never touches the database |
| 13 | `GET /api/health/ready` | No | Any | 200 or 503 | Added: checks the database |

### 6.3 `POST /api/auth/register`

| Item | Detail |
| --- | --- |
| Purpose | Create a user account with the `user` role |
| Authentication, authorization | None |
| Request body | `{ "name", "email", "password" }`; unknown keys, including `role`, are rejected |
| Success | `201 { data: { user: UserDTO } }`. The password hash is never returned. |
| Errors | `400 VALIDATION_ERROR` (missing field, invalid email, short or long password, unknown key); `409 EMAIL_TAKEN` |
| Validation | `name` 1 to 100 characters after trimming; `email` valid format, at most 255 characters, trimmed and lowercased; `password` 8 to 72 characters (72 is bcrypt's byte limit) |

### 6.4 `POST /api/auth/login`

| Item | Detail |
| --- | --- |
| Purpose | Exchange credentials for a JWT |
| Authentication, authorization | None |
| Request body | `{ "email", "password" }` |
| Success | `200 { data: { token, user: UserDTO } }` |
| Errors | `400 VALIDATION_ERROR`; `401 INVALID_CREDENTIALS`, with an identical message and shape whether the email is unknown or the password is wrong |
| Validation | Email normalised as in register; password non-empty |

### 6.5 `POST /api/events`

| Item | Detail |
| --- | --- |
| Purpose | Add an event |
| Authentication, authorization | Token required; `admin` only |
| Request body | `{ "code", "name", "venue", "category", "dateTime", "ticketPrice", "seatsAvailable" }` |
| Success | `201 { data: EventDTO }`, with `totalSeats` equal to `seatsAvailable` |
| Errors | `400 VALIDATION_ERROR`; `401`; `403 FORBIDDEN`; `409 EVENT_CODE_TAKEN` |
| Validation | `code` normalised to trimmed uppercase, 3 to 20 characters from letters, digits and hyphen; `name` and `venue` 1 to 150 characters; `category` one of concert, conference, sports, theatre; `dateTime` a full ISO 8601 timestamp with `Z` or an offset; `ticketPrice` at least 0 with at most 2 decimals; `seatsAvailable` an integer from 0 up |
| Notes | Uniqueness relies on the database index, so two simultaneous creates with one code produce one 201 and one 409. |

### 6.6 `GET /api/events`

| Item | Detail |
| --- | --- |
| Purpose | List upcoming events |
| Authentication, authorization | Token required; any role |
| Request | No parameters |
| Success | `200 { data: EventDTO[] }`, events with `dateTime` after now, soonest first. Sold-out events are included so the UI can show them as sold out. |
| Errors | `401` |
| Validation | None |

### 6.7 `GET /api/events/search`

| Item | Detail |
| --- | --- |
| Purpose | Filter events by name, venue, category, date range or price range |
| Authentication, authorization | Token required; any role |
| Query parameters | `name`, `venue`, `category`, `dateFrom`, `dateTo`, `minPrice`, `maxPrice`. All optional. |
| Success | `200 { data: EventDTO[] }`, soonest first. An empty result is `200` with an empty array. |
| Errors | `400 VALIDATION_ERROR` (bad value, unknown parameter, `dateFrom` after `dateTo`, `minPrice` above `maxPrice`); `401` |
| Matching rules | `name` and `venue`: case-insensitive "contains", with `%` and `_` treated as ordinary characters. `category`: exact. Date and price bounds are inclusive. Filters combine with AND. With no date filter only upcoming events are returned; with `dateFrom` or `dateTo` every match is returned, past events included (Q-03). |
| Notes | Registered before any parameterised event route so `search` is never read as an ID. All values reach the database as bound parameters, never concatenated into SQL. |

### 6.8 `PUT /api/events/:id`

| Item | Detail |
| --- | --- |
| Purpose | Update an event's details |
| Authentication, authorization | Token required; `admin` only |
| Request | Path `:id` a UUID. Body `{ "code", "name", "venue", "category", "dateTime", "ticketPrice" }`, all required (a full replace of these fields). A `seatsAvailable` or `totalSeats` key is rejected with a message pointing to add-seats (Q-05). |
| Success | `200 { data: EventDTO }` |
| Errors | `400 VALIDATION_ERROR`; `401`; `403`; `404 EVENT_NOT_FOUND`; `409 EVENT_CODE_TAKEN` |
| Validation | Same field rules as create |
| Notes | An event may keep its own code without conflicting with itself. Existing bookings keep the price they were made at. Seat counts are untouched, so an update can never lose a concurrent booking. |

### 6.9 `DELETE /api/events/:id`

| Item | Detail |
| --- | --- |
| Purpose | Delete an event |
| Authentication, authorization | Token required; `admin` only |
| Request | Path `:id` a UUID; no body |
| Success | `204`, no body |
| Errors | `400` malformed ID; `401`; `403`; `404 EVENT_NOT_FOUND`; `409 EVENT_HAS_BOOKINGS` when any booking, confirmed or cancelled, references the event (Q-06) |
| Validation | UUID format |

### 6.10 `POST /api/events/:id/book`

| Item | Detail |
| --- | --- |
| Purpose | Book tickets for an event as the logged-in user |
| Authentication, authorization | Token required; any role. The user comes from the token, never from the body. |
| Request | Path `:id` a UUID. Body `{ "tickets": 2 }` |
| Success | `201 { data: BookingDTO }`, status `confirmed`, `totalPrice` equal to the price at that moment times `tickets` |
| Errors | `400 VALIDATION_ERROR` (tickets missing, not a number, not an integer, below 1); `401`; `404 EVENT_NOT_FOUND`; `409 EVENT_STARTED`; `409 SOLD_OUT`; `409 INSUFFICIENT_SEATS` with the current `seatsAvailable` in `details` |
| Validation | `tickets` must be a JSON number, a whole number, at least 1. A string such as `"2"` is rejected. Whether it exceeds the seats is decided by the database update, not by a prior read. |
| Failure precedence | Shape (400), then event exists (404), then event started (409), then sold out (409), then too many tickets (409). Seats never change on any failure. |

### 6.11 `POST /api/events/:id/add-seats`

| Item | Detail |
| --- | --- |
| Purpose | Increase an event's capacity |
| Authentication, authorization | Token required; `admin` only |
| Request | Path `:id` a UUID. Body `{ "seats": 50 }` |
| Success | `200 { data: EventDTO }` with `seatsAvailable` and `totalSeats` both raised by `seats` |
| Errors | `400 VALIDATION_ERROR` (missing, not a number, not an integer, below 1, above the sanity bound); `401`; `403`; `404 EVENT_NOT_FOUND` |
| Notes | The increase is a single atomic update, so it cannot overwrite a concurrent booking. It works on a sold-out event and makes it bookable again. |

### 6.12 `GET /api/bookings/me`

| Item | Detail |
| --- | --- |
| Purpose | List the logged-in user's bookings |
| Authentication, authorization | Token required; any role. Only the caller's rows are ever returned. |
| Request | No parameters |
| Success | `200 { data: BookingDTO[] }`, newest first, confirmed and cancelled together, each with its event summary and `canCancel` |
| Errors | `401` |
| Validation | None |

### 6.13 `POST /api/bookings/:id/cancel`

| Item | Detail |
| --- | --- |
| Purpose | Cancel a booking and return its tickets to the event |
| Authentication, authorization | Token required. Only the user who made the booking; an admin cannot cancel someone else's booking, because the PDF says only that user can. |
| Request | Path `:id` a UUID; no body |
| Success | `200 { data: BookingDTO }` with status `cancelled`, `cancelledAt` set and `canCancel` false |
| Errors | `400` malformed ID; `401`; `403 FORBIDDEN` (not the owner); `404 BOOKING_NOT_FOUND`; `409 ALREADY_CANCELLED`; `409 EVENT_STARTED` |
| Check precedence | Not found (404), then not the owner (403), then already cancelled (409), then event started (409). Tests CAN-12 pins this order. |

### 6.14 Health routes (added, not in the PDF)

`GET /api/health` returns `200 { data: { status: "ok" } }` without touching the database; keep-alive pings and Render's health check use it. `GET /api/health/ready` runs a trivial query and returns `200` or `503`; it is for humans and smoke tests, not for pings, because each call wakes the sleeping database (Section 12).

## 7. Business logic and reliability analysis

Overselling is prevented by making the seat check and the seat decrement one atomic database statement inside a transaction; every other booking rule sits on top of that guarantee. This is the part of the kata where a reviewer will probe hardest, so it gets the most design and test effort.

### 7.1 Race conditions and their prevention

| # | Race | What goes wrong without protection | Prevention | Test |
| --- | --- | --- | --- | --- |
| R1 | Two or 100 concurrent bookings read "1 seat left" | Multiple requests decrement; the event is oversold | Check and decrement are one conditional `UPDATE` inside a transaction; PostgreSQL's row lock makes waiting requests re-check against the committed result, while `pg.Pool` (`max: 25`, `connectionTimeoutMillis: 15000`) and Prisma `maxWait: 15000` prevent pool/lock timeouts | CON-01, CON-02, CON-09 |
| R2 | Admin add-seats overlaps a booking | A read-modify-write with absolute numbers overwrites the other change | Only relative changes (`seats = seats + n`, `seats = seats - n`), never writing an absolute value | CON-04 |
| R3 | Two cancels of one booking | Both see `confirmed`; seats are returned twice | Cancel claims the booking with a conditional update on `status = confirmed`; only the winner returns seats | CON-03 |
| R4 | Failure between decrementing seats and writing the booking | Seats vanish with no booking, or a booking exists without seats | One transaction; any error rolls everything back | BK-17, CAN-10 |
| R5 | Two admins create the same code at once | Check-then-insert lets both pass | The unique index decides; a violation is mapped to a 409 | EVT-04 |
| R6 | Two registrations with one email | Same as R5 | Unique index on email | CON-08 |
| R7 | Admin changes the price during a booking | The booking could record a stale price | The price is read from the row the reservation update returned | BK-02 |
| R8 | The event starts while the request is in flight | A booking slips in at the boundary | The time condition is part of the same atomic update, using one `now` per request; a window of milliseconds remains and is accepted | BK-11 |
| R9 | An event is deleted while someone books it | Orphaned booking | Foreign key `RESTRICT`: either the booking lands first and the delete is refused, or the delete lands first and the booking finds no event | EVT-21, DBC-04 |

### 7.2 Approaches compared

| Approach | How it works | Strengths | Weaknesses | Verdict |
| --- | --- | --- | --- | --- |
| A. Conditional atomic `UPDATE` in a transaction | One statement lowers seats only if enough remain and the event has not started, and returns the row | Atomic by itself; no explicit locks, no retries; works behind a connection pooler; expressible in Prisma without raw SQL | A failed update needs a follow-up read to say which rule failed | **Recommended** |
| B. `SELECT ... FOR UPDATE`, check, then `UPDATE` | Lock the row, read it, decide, write | Easy to read aloud | Raw SQL in Prisma; the lock lasts across several round trips | Fallback if A surprises us |
| C. Optimistic version column with retry | Write succeeds only if the version is unchanged | No locks | Retry loop; unfair under contention | Rejected |
| D. `SERIALIZABLE` isolation with retry | The database aborts conflicting transactions | Strongest guarantee | Needs retry handling and is harder to test | Rejected as unnecessary |
| E. In-process mutex | A lock inside the Node process | Simple | Breaks with two instances or a restart | Rejected |

Under PostgreSQL's default isolation level, a blocked `UPDATE` re-evaluates its `WHERE` condition against the newest committed version of the row once the lock is released. That behaviour is what turns approach A into a correct seat counter without any special isolation setting.

To survive high-burst contention (such as 100 customers clicking Book simultaneously on a single remaining seat, `CON-09`) without hitting PostgreSQL's default `max_connections = 100` limit or Prisma `P2028` transaction-wait timeouts, `pg.Pool` is configured with `max: 25` and `connectionTimeoutMillis: 15000`, and interactive transactions use `maxWait: 15000` and `timeout: 10000`. Request 1 acquires the row lock, updates `seatsAvailable` from `1` to `0`, and commits `201`; the remaining 99 requests queue cleanly, re-evaluate `WHERE seatsAvailable >= tickets`, match `0` rows, and return `409 SOLD_OUT` (or `409 INSUFFICIENT_SEATS` when requesting more than 1 ticket) with zero `500` errors.

### 7.3 Booking workflow (pseudocode)

```text
book(userId, eventId, tickets):
  require tickets is a whole number >= 1          // else 400
  now = clock.now()

  transaction:
    event = events.reserveSeats(eventId, tickets, now)
      // ONE atomic statement:
      //   UPDATE events SET seatsAvailable = seatsAvailable - tickets
      //   WHERE id = eventId AND seatsAvailable >= tickets AND dateTime > now
      //   RETURNING the updated row, including ticketPrice
    if no row was updated:
      read the event to explain why, in this order
        not found             -> 404 EVENT_NOT_FOUND
        dateTime <= now       -> 409 EVENT_STARTED
        seatsAvailable == 0   -> 409 SOLD_OUT
        otherwise             -> 409 INSUFFICIENT_SEATS (report seatsAvailable)

    unitPrice  = event.ticketPrice                // price snapshot
    totalPrice = unitPrice * tickets              // exact decimal arithmetic
    booking = bookings.create(userId, eventId, tickets, unitPrice,
                              totalPrice, status = confirmed, bookedAt = now)
    // an error anywhere above rolls back the seat change as well

  return booking with its event summary
```

### 7.4 Two simultaneous bookings for the last seat

```mermaid
sequenceDiagram
  participant A as Request A
  participant B as Request B
  participant DB as PostgreSQL
  Note over DB: Event has 1 seat available
  A->>DB: BEGIN, UPDATE seats minus 1 where seats at least 1
  B->>DB: BEGIN, UPDATE seats minus 1 where seats at least 1
  Note over DB: A holds the row lock and B waits
  DB-->>A: 1 row updated, seats now 0
  A->>DB: INSERT booking, COMMIT
  Note over DB: B re-checks its condition on committed data
  DB-->>B: 0 rows updated
  B->>DB: read event, then ROLLBACK
  Note over B: B returns 409 SOLD_OUT
```

### 7.5 Cancellation workflow (pseudocode)

```text
cancel(userId, bookingId):
  now = clock.now()

  transaction:
    booking = bookings.findWithEvent(bookingId)
    if none                          -> 404 BOOKING_NOT_FOUND
    if booking.userId != userId      -> 403 FORBIDDEN
    if booking.status == cancelled   -> 409 ALREADY_CANCELLED     // fast path, informational
    if booking.event.dateTime <= now -> 409 EVENT_STARTED

    changed = bookings.markCancelledIfConfirmed(bookingId, now)
      // UPDATE bookings SET status = cancelled, cancelledAt = now
      // WHERE id = bookingId AND status = confirmed
      // returns how many rows changed
    if changed == 0 -> 409 ALREADY_CANCELLED       // lost the race to another cancel

    events.addAvailableSeats(booking.eventId, booking.tickets)
      // UPDATE events SET seatsAvailable = seatsAvailable + tickets WHERE id = eventId

  return the updated booking
```

The early status check is only a friendly shortcut. The conditional update is what guarantees seats return exactly once. The booking path never locks an existing booking row, and the cancel path locks a booking before an event, so the two cannot wait on each other in a cycle.

### 7.6 Add-seats workflow (pseudocode)

```text
addSeats(eventId, seats):
  require seats is a whole number between 1 and the sanity bound
  event = events.incrementCapacity(eventId, seats)
    // UPDATE events SET seatsAvailable = seatsAvailable + seats,
    //                   totalSeats = totalSeats + seats WHERE id = eventId
  if no row was updated -> 404 EVENT_NOT_FOUND
  return event
```

### 7.7 Rollback behaviour and how it is tested

The service wraps the whole workflow in one Prisma interactive transaction. Any thrown error, including the typed 409 errors, rolls the transaction back. To prove it, tests BK-17 and CAN-10 inject a repository double that throws after the first write, then assert that seats and booking status are exactly as before. Keep the transaction short: no network calls, no logging of large objects, and Prisma's default transaction timeout left in place.

### 7.8 Event start-time validation

One `Clock` interface supplies "now". The app factory accepts it, so tests can freeze time. The rule is strict: an event whose `dateTime` is at or before now has started, for both booking and cancelling. Unit tests cover the exact boundary with a fixed clock; integration tests use events one hour ahead or behind, plus a frozen-clock test at the boundary.

### 7.9 Data-consistency invariants

| # | Invariant | Enforced by |
| --- | --- | --- |
| I1 | `0 <= seatsAvailable <= totalSeats` | `CHECK` constraints; conditional updates |
| I2 | `totalSeats - seatsAvailable` equals the sum of tickets on confirmed bookings | Workflow design; CON-06 checks it after random operation sequences |
| I3 | `totalPrice = unitPrice * tickets` | `CHECK` constraint; BK-03 |
| I4 | A booking is cancelled exactly when `cancelledAt` is set | `CHECK` constraint; CAN-01 |
| I5 | Every booking points to an existing user and event | Foreign keys |

## 8. TDD strategy and test matrix

The test strategy is one failing test at a time, committed before the code that fixes it, with the failure and the fix visible as separate commits. The PDF asks for a "clear Red-Green-Refactor pattern" in the history, especially for backend logic, so the commit history is itself a deliverable.

### 8.1 The loop

1. **Pick** one behaviour: one row of the matrix below.
2. **RED.** Write one test. Run it and confirm it fails for the right reason, meaning an assertion about missing behaviour, not an import error or typo. Commit as `test(scope): RED - <behaviour>`. Put the failure message in the commit body.
3. **GREEN.** Write the least code that passes. Run the whole suite. Commit as `feat(scope): GREEN - <behaviour>` (or `fix`).
4. **REFACTOR.** With everything green, improve names and structure. Commit as `refactor(scope): ...` only when something actually changed.
5. **Repeat** with the next row.

Slice vertically: finish one behaviour through route, service and repository before starting the next. Never write all tests first and all code afterwards; that is not how the loop works and the history would show it.

**Integrity rules.** Do not reorder, squash, rewrite or back-date commits. RED commits really fail, which means CI will show a red mark on them; the README should say so on purpose, because it is the evidence. A new test or file that only compiles with a stub is committed with the stub, and the commit body says the stub deliberately does nothing. If a test was wrong, fix it in its own commit and say so.

**Using AI inside the loop.** Ask the AI to propose cases from the matrix and to draft a test; you read it, run it, and confirm it fails correctly before committing. The same applies to the implementation. Every commit the AI touched carries the co-author trailer (Section 11).

### 8.2 Test levels and tooling

| Level | Code | What it tests | Tools | Database |
| --- | --- | --- | --- | --- |
| Unit (U) | Domain helpers, services, middleware, mappers | Rules in isolation, using fake repositories and a fake clock | Vitest | None |
| Integration (I) | The whole API over HTTP | Routes, validation, auth, SQL, constraints, concurrency | Vitest and Supertest | Real PostgreSQL test database |
| Frontend (F) | Pages and components | Behaviour a user sees, with the API mocked | Vitest, React Testing Library, MSW | None |
| End-to-end (E) | Deployed app | Manual smoke script on production; one optional Playwright test only if time is left | Browser | Neon |

The integration database is a separate PostgreSQL database. A global setup applies the real migrations; each test truncates the tables it uses; database-backed files run serially. In CI a PostgreSQL service container provides it; locally Docker Compose does. If Docker is unavailable on your laptop, a dedicated Neon branch is the fallback.

### 8.3 Backend order of work

| Slice | Behaviours | Test IDs |
| --- | --- | --- |
| S0 | Walking skeleton: environment validation, app factory, health route, error handler | U-level checks, AUTHZ-11 |
| S1 | Schema, migration, database constraints | DBC-01 to DBC-07 |
| S2 | Register and login, token service | AUTH-01 to AUTH-14 |
| S3 | Authenticate and authorize middleware | AUTHZ-01 to AUTHZ-10 |
| S4 | Create and list events | EVT-01 to EVT-14 |
| S5 | Update, delete, add-seats | EVT-15 to EVT-27 |
| S6 | Search | SRCH-01 to SRCH-15 |
| S7 | Book | BK-01 to BK-17 |
| S8 | Cancel | CAN-01 to CAN-12 |
| S9 | My bookings | MB-01 to MB-08 |
| S10 | Concurrency and invariants | CON-01 to CON-09 |

### 8.4 Frontend testing honesty

The PDF stresses backend TDD. On the frontend, stateful behaviour that carries business meaning is written test-first with the same RED and GREEN commits: the book button's disabled states, the ticket stepper limits, cancel-button visibility, the auth guard and the admin guard. Presentational pieces such as layout and cards are tested after, and the README says which is which.

### 8.5 Coverage and the test report

Coverage uses Vitest's v8 provider. Thresholds enforced in CI: backend 85% lines overall and 90% for services and domain helpers; frontend 70%. A script generates `docs/test-report/` from real runs (verbose test list plus a coverage summary), and the README embeds the summary. Nothing in the report is typed by hand. Before submitting, do a five-minute mutation spot check by hand: flip one comparison in the seat reservation, confirm a test fails, and revert. It proves the tests guard behaviour and do not merely execute lines.

### 8.6 How the Git history shows tests first

A reviewer running `git log --oneline --reverse` should see triples like this:

| Commit | Message | Test state |
| --- | --- | --- |
| 1 | `test(bookings): RED - reject booking when tickets exceed seats available` | New test fails with the 409 expected, 200 received |
| 2 | `feat(bookings): GREEN - reject booking above seats available` | Whole suite passes |
| 3 | `refactor(bookings): move seat reservation into the repository` | Whole suite still passes |

The commit body of each RED commit records the real failure output in a line or two. Together with the CI run history, this gives a reviewer verifiable evidence, which a claim in the README could not.

### 8.7 Test matrix

Levels: U unit, I integration, F frontend, M manual smoke. Tests share four named fixtures so the tables stay short.

| Fixture | Definition |
| --- | --- |
| Asha, Ben | Two registered users with the `user` role |
| Root | The seeded admin |
| E-OPEN | Price 100.00, 10 seats, starts in 7 days |
| E-LAST | Price 100.00, 1 seat, starts in 7 days |
| E-SOLD | Seats available 0, starts in 7 days |
| E-PAST | Started yesterday |

**Authentication**

| ID | Scenario | Initial conditions | Input | Expected result | Level |
| --- | --- | --- | --- | --- | --- |
| AUTH-01 | Register with valid data | No user with the email | name, email, 8+ character password | 201; user has id, name, email, role `user`; no password or hash field | I |
| AUTH-02 | Password stored hashed | After AUTH-01 | Read the user row | Hash differs from the password and verifies with bcrypt | I |
| AUTH-03 | Duplicate email in another case | `asha@example.com` exists | Register `ASHA@Example.com` | 409 `EMAIL_TAKEN`; still one row | I |
| AUTH-04 | Invalid email format | None | `email: "not-an-email"` | 400 naming `email` | U |
| AUTH-05 | Password too short | None | 7-character password | 400 naming `password` | U |
| AUTH-06 | Password too long | None | 73-character password | 400 naming `password` | U |
| AUTH-07 | Role cannot be chosen | None | Body includes `role: "admin"` | 400 unknown key; no user created | I |
| AUTH-08 | Missing fields | None | Body without name, without email, without password | 400 each, naming the field | I |
| AUTH-09 | Email normalised | None | Register `" Asha@Example.com "` | Stored as `asha@example.com`; login with that address works | I |
| AUTH-10 | Login succeeds | Asha registered | Correct credentials | 200; token verifies; carries user id, role and a 24-hour expiry | I |
| AUTH-11 | Wrong password | Asha registered | Wrong password | 401 `INVALID_CREDENTIALS` | I |
| AUTH-12 | Unknown email | No such user | Any password | 401 with the same code, message and shape as AUTH-11 | I |
| AUTH-13 | Login with missing fields | None | Empty body | 400 | I |
| AUTH-14 | Token service behaviour | Fixed secret and clock | Sign and verify; then expired, tampered, wrong-secret tokens | Valid token verifies; each bad one throws its typed error | U |

**Authorization**

| ID | Scenario | Initial conditions | Input | Expected result | Level |
| --- | --- | --- | --- | --- | --- |
| AUTHZ-01 | No token on every protected route | None | Each of the nine protected routes, no header | 401 `UNAUTHENTICATED` each | I |
| AUTHZ-02 | Malformed header | None | `Token abc`; `Bearer` alone; `Bearer a.b` | 401 each | I |
| AUTHZ-03 | Expired token | Token with a past expiry | `GET /api/events` | 401 `TOKEN_EXPIRED` | I |
| AUTHZ-04 | Token signed with another secret | Forged token claiming admin | `POST /api/events` | 401; no event created | I |
| AUTHZ-05 | Token for a user who no longer exists | Valid token, user row removed | `GET /api/events` | 401. Applies only if Section 15 decision "look up the user on each request" is accepted. | I |
| AUTHZ-06 | User cannot create events | Asha logged in | Valid event body | 403 `FORBIDDEN`; no event row | I |
| AUTHZ-07 | User cannot update, delete or add seats | Asha logged in, E-OPEN | PUT, DELETE, add-seats | 403 each; event unchanged | I |
| AUTHZ-08 | Admin can use admin routes | Root logged in | Same calls with valid input | Success (asserted in the EVT rows) | I |
| AUTHZ-09 | `authorize` middleware in isolation | Fake request objects | Role admin; role user; no user | Admin passes; user gets a forbidden error; no user gets an unauthenticated error | U |
| AUTHZ-10 | Role claim cannot be edited | Asha's token with the role changed to admin | Admin route | 401, because the signature fails | I |
| AUTHZ-11 | Health route is public | No token | `GET /api/health` | 200 `{ data: { status: "ok" } }` | I |

**Events: create, list, update, delete, add seats**

| ID | Scenario | Initial conditions | Input | Expected result | Level |
| --- | --- | --- | --- | --- | --- |
| EVT-01 | Admin creates a valid event | Root logged in | All fields valid, 50 seats | 201; id is a UUID; `seatsAvailable` and `totalSeats` both 50; code uppercased | I |
| EVT-02 | Duplicate code on create | An event with code `EV-100` exists | Create with `EV-100` | 409 `EVENT_CODE_TAKEN`; still one row with that code | I |
| EVT-03 | Duplicate code differing in case or spaces | `EV-100` exists | Create with `" ev-100 "` | 409 `EVENT_CODE_TAKEN` | I |
| EVT-04 | Simultaneous creates with one code | No events | Two parallel POSTs with the same code | One 201, one 409; one row | I |
| EVT-05 | Missing required field | Root logged in | Body missing each field in turn | 400 naming the missing field | I |
| EVT-06 | Name or venue blank or too long | Root | `"   "`; 151 characters | 400 | U |
| EVT-07 | Invalid price | Root | `-1`; `10.999`; `"abc"` | 400 each; `0` accepted as a free event | U |
| EVT-08 | Invalid seats | Root | `-1`; `2.5`; `"10"` | 400 each; `0` accepted | U |
| EVT-09 | Unknown category | Root | `"festival"` | 400 | U |
| EVT-10 | Invalid or ambiguous date | Root | `"tomorrow"`; `"2026-12-20"` (no time) | 400 each; a full ISO timestamp with an offset is accepted | U |
| EVT-11 | List shows upcoming events only, soonest first | E-OPEN, E-LAST, E-PAST | `GET /api/events` | E-LAST and E-OPEN ordered by `dateTime`; E-PAST absent | I |
| EVT-12 | Sold-out event is still listed | E-SOLD | `GET /api/events` | E-SOLD present with `seatsAvailable` 0 | I |
| EVT-13 | Empty list | No events | `GET /api/events` | 200 with `data: []` | I |
| EVT-14 | Start-time boundary | Frozen clock; one event at exactly now, one a second later | `GET /api/events` | The first is excluded, the second included | U |
| EVT-15 | Update an event | E-OPEN, Root | New name, venue, price, date | 200 with new values; seats unchanged; `updatedAt` changed | I |
| EVT-16 | Update unknown or malformed ID | Root | A random UUID; `"abc"` | 404 `EVENT_NOT_FOUND`; 400 | I |
| EVT-17 | Update to another event's code | Two events | Set one's code to the other's | 409 `EVENT_CODE_TAKEN`; updating with its own code returns 200 | I |
| EVT-18 | Seats in the update body | E-OPEN | Body contains `seatsAvailable` | 400 pointing to add-seats; seats unchanged | I |
| EVT-19 | Price change leaves old bookings alone | Asha booked at 100.00 | Root sets price 150.00 | The old booking still shows 100.00; a new booking uses 150.00 | I |
| EVT-20 | Delete an event with no bookings | E-OPEN | `DELETE` as Root | 204; event gone from the list | I |
| EVT-21 | Delete an event that has bookings | Asha has a booking, even a cancelled one | `DELETE` as Root | 409 `EVENT_HAS_BOOKINGS`; event and bookings intact | I |
| EVT-22 | Delete an unknown event | Root | A random UUID | 404 | I |
| EVT-23 | Add seats | E-OPEN with 10 seats | `{ "seats": 50 }` | 200; `seatsAvailable` 60 and `totalSeats` 60 | I |
| EVT-24 | Invalid add-seats value | E-OPEN | `0`, `-5`, `1.5`, `"10"`, missing | 400 each; seats unchanged | I |
| EVT-25 | Add-seats above the sanity bound | E-OPEN | `1000001` | 400; no overflow | U |
| EVT-26 | Add seats to an unknown event | Root | A random UUID | 404 | I |
| EVT-27 | Added seats revive a sold-out event | E-SOLD | Root adds 5; Asha books 2 | Add-seats 200; booking 201 | I |

**Search**

| ID | Scenario | Initial conditions | Input | Expected result | Level |
| --- | --- | --- | --- | --- | --- |
| SRCH-01 | Name contains, any case | Events "Rock Night", "Jazz Eve" | `name=rock` | Only Rock Night | I |
| SRCH-02 | Venue contains | Events at different venues | `venue=arena` | Only matching venues | I |
| SRCH-03 | Category exact | Mixed categories | `category=sports` | Only sports events | I |
| SRCH-04 | Date range is inclusive | Events exactly on both edges and outside | `dateFrom` and `dateTo` equal to two events' times | Both edge events returned; outside ones excluded | I |
| SRCH-05 | One-sided date range | Events across several dates | Only `dateFrom`; only `dateTo` | The correct side each time | I |
| SRCH-06 | Price range is inclusive | Prices 50, 100, 200 | `minPrice=100&maxPrice=200` | 100 and 200 returned | I |
| SRCH-07 | One-sided price range | As above | Only `minPrice`; only `maxPrice` | The correct side each time | I |
| SRCH-08 | Filters combine with AND | Varied events | `category`, `maxPrice` and `name` together | Only events matching all three | I |
| SRCH-09 | No filters | E-OPEN, E-PAST | No parameters | Same as `GET /api/events`; past excluded | I |
| SRCH-10 | No match | Events exist | `name=zzz` | 200 with `data: []` | I |
| SRCH-11 | Invalid filters | None | `minPrice=10&maxPrice=5`; `dateFrom` after `dateTo`; `minPrice=abc`; `category=x`; an unknown parameter | 400 each | I |
| SRCH-12 | Past date range returns past events | E-PAST | `dateFrom` and `dateTo` around yesterday | E-PAST returned (Q-03) | I |
| SRCH-13 | Wildcards are literal | An event named "100% Fun" and another | `name=%` | Only the event containing a literal percent sign | I |
| SRCH-14 | Injection-shaped input | Events exist | `name=' OR 1=1 --` | 200 with no match; tables intact | I |
| SRCH-15 | Route precedence and authentication | None | `PUT /api/events/search` as Root; `GET /api/events/search` with no token | 400 invalid UUID, not treated as a search; 401 | I |

**Booking and seat availability**

| ID | Scenario | Initial conditions | Input | Expected result | Level |
| --- | --- | --- | --- | --- | --- |
| BK-01 | Successful booking | Asha logged in; E-OPEN (100.00, 10 seats) | `{ "tickets": 2 }` | 201; booking has Asha, E-OPEN, tickets 2, unit price 100.00, total 200.00, status `confirmed`, `bookedAt` about now; event seats 8 | I |
| BK-02 | Price snapshot survives a price change | Asha booked E-OPEN at 100.00 | Root sets price 150.00; Ben books 1 | Asha's booking stays at 100.00; Ben's is at 150.00 | I |
| BK-03 | Exact decimal total | Price 19.99 | 3 tickets | Total is exactly 59.97 | U |
| BK-04 | Minimum ticket count | E-OPEN | `{ "tickets": 1 }` | 201; seats 9 | I |
| BK-05 | Booking exactly the remaining seats | E-OPEN, 10 seats | `{ "tickets": 10 }` | 201; seats 0 | I |
| BK-06 | One more than remaining | E-OPEN, 10 seats | `{ "tickets": 11 }` | 409 `INSUFFICIENT_SEATS` reporting 10 available; no booking; seats still 10 | I |
| BK-07 | Sold-out event | E-SOLD | `{ "tickets": 1 }` | 409 `SOLD_OUT`; seats 0; no booking | I |
| BK-08 | Invalid ticket values | E-OPEN | `0`, `-1`, `1.5`, `"2"`, `null`, `true`, `[]`, `{}` | 400 each; seats unchanged; no booking | I |
| BK-09 | Body missing or the wrong shape | E-OPEN | No body; empty object; array body | 400 each; seats unchanged | I |
| BK-10 | Event already started | E-PAST | `{ "tickets": 1 }` | 409 `EVENT_STARTED`; no booking | I |
| BK-11 | Boundary: event starts exactly now | Frozen clock | 1 ticket | 409 `EVENT_STARTED` | U |
| BK-12 | Boundary: event starts one second from now | Frozen clock | 1 ticket | 201 | U |
| BK-13 | Unknown or malformed event | Asha | A random UUID; `"abc"` | 404 `EVENT_NOT_FOUND`; 400 | I |
| BK-14 | Unauthenticated | E-OPEN | No token | 401; seats unchanged | I |
| BK-15 | Same user books twice | E-OPEN | 2 tickets, then 3 | Two separate bookings; seats 5 (no per-user cap, Q-14) | I |
| BK-16 | Admin can book | Root logged in | 1 ticket | 201 | I |
| BK-17 | Failure after reserving seats rolls back | A repository double throws when creating the booking | 2 tickets | 500; seats and bookings exactly as before | I |

**My bookings**

| ID | Scenario | Initial conditions | Input | Expected result | Level |
| --- | --- | --- | --- | --- | --- |
| MB-01 | Only the caller's bookings, newest first | Asha has 2, Ben has 1 | `GET /api/bookings/me` as Asha | Asha's two, newest first | I |
| MB-02 | Cancelled bookings are included | Asha cancelled one | Same | Both returned with their statuses | I |
| MB-03 | Event summary included | Asha has a booking | Same | Each item has event name, code, venue and `dateTime` | I |
| MB-04 | No bookings | A new user | Same | 200 with `data: []` | I |
| MB-05 | Unauthenticated | None | No token | 401 | I |
| MB-06 | Isolation between users | Ben has booked | Asha's request | Ben's booking never appears | I |
| MB-07 | `canCancel` is true when allowed | Confirmed booking, future event | Same | `canCancel: true` | I |
| MB-08 | `canCancel` is false otherwise | A cancelled booking; a confirmed booking on a started event | Same | `canCancel: false` for both | I |

**Cancellation**

| ID | Scenario | Initial conditions | Input | Expected result | Level |
| --- | --- | --- | --- | --- | --- |
| CAN-01 | Owner cancels before the event | Asha booked 3 of E-OPEN (7 left) | `POST /api/bookings/:id/cancel` | 200; status `cancelled`, `cancelledAt` set, `canCancel` false; seats back to 10 | I |
| CAN-02 | Cancel twice | Booking already cancelled | Cancel again | 409 `ALREADY_CANCELLED`; seats not raised again | I |
| CAN-03 | Another user cancels | Asha's booking | Ben cancels | 403 `FORBIDDEN`; booking and seats unchanged | I |
| CAN-04 | Admin cancels someone else's booking | Asha's booking | Root cancels | 403; unchanged | I |
| CAN-05 | Event already started | Confirmed booking on E-PAST, inserted directly | Asha cancels | 409 `EVENT_STARTED`; unchanged | I |
| CAN-06 | Start-time boundary | Frozen clock: one event at now, one a second ahead | Cancel a booking on each | First 409, second 200 | U |
| CAN-07 | Unknown or malformed booking | Asha | A random UUID; `"abc"` | 404 `BOOKING_NOT_FOUND`; 400 | I |
| CAN-08 | Unauthenticated | A booking | No token | 401 | I |
| CAN-09 | Freed seats can be rebooked | E-LAST booked by Asha, now sold out | Asha cancels; Ben books 1 | Cancel 200; Ben's booking 201 | I |
| CAN-10 | Failure while returning seats rolls back | A repository double throws when adding seats back | Cancel | 500; booking still `confirmed`; seats unchanged | I |
| CAN-11 | Multi-ticket cancellation restores the exact count | Booking of 3 tickets | Cancel | Seats rise by exactly 3 | I |
| CAN-12 | Check precedence | (a) unknown ID by anyone; (b) another user's cancelled booking; (c) own cancelled booking on a started event | Cancel each | (a) 404; (b) 403; (c) 409 `ALREADY_CANCELLED` | I |

**Database constraints.** These tests talk to the real test database directly (through Prisma's raw query support or a plain `pg` client), bypassing the application, so they prove the database defends itself even if the code does not.

| **ID** | **Scenario**                                    | **Initial conditions**                  | **Input**                                                                                                                                                  | **Expected result**                                                                                                                       | **Level** |
|--------|-------------------------------------------------|-----------------------------------------|------------------------------------------------------------------------------------------------------------------------------------------------------------|-------------------------------------------------------------------------------------------------------------------------------------------|-----------|
| DBC-01 | Event CHECK constraints                         | Migrated database                       | Raw writes: `seatsAvailable` of -1; `ticketPrice` of -0.01; `totalSeats` below `seatsAvailable`; an update raising `seatsAvailable` above `totalSeats`     | Each is rejected with a check violation; the boundary values (0 seats, price 0, seats equal to total) are accepted                        | I         |
| DBC-02 | Booking CHECK constraints                       | A user and an event exist               | `tickets` of 0; `totalPrice` not equal to `unitPrice` times `tickets`; status `CANCELLED` with no `cancelledAt`; status `CONFIRMED` with `cancelledAt` set | Each is rejected; a consistent confirmed row and a consistent cancelled row are accepted                                                  | I         |
| DBC-03 | Unique and normalised event code                | One event with code `EV-100`            | Insert `EV-100` again; insert `ev-100`; insert ` EV-100`                                                                                                   | The first fails the unique index; the other two fail the normalisation check; one row remains                                             | I         |
| DBC-04 | Foreign keys restrict deletion                  | A booking exists, even a cancelled one  | Delete its event; delete its user; insert a booking for an unknown event and for an unknown user                                                           | All four are rejected with foreign-key violations; every row is intact                                                                    | I         |
| DBC-05 | Real PostgreSQL; migrations apply cleanly       | Empty database                          | Apply all migrations, then ask the server for its version                                                                                                  | Migrations apply in order without error; the version names PostgreSQL; the three tables, three enums and six indexes of Section 5.3 exist | I         |
| DBC-06 | Enums and email normalisation at database level | Migrated database                       | Event category `festival`; booking status `PENDING`; user role `OWNER`; two users whose emails differ only in case or surrounding spaces                   | Each is rejected by an enum, check or unique violation                                                                                    | I         |
| DBC-07 | Exact types round-trip                          | Session time zone set to a non-UTC zone | Store prices 19.99, 0.10 and 99999999.99; store an instant with a +05:30 offset and read it back; insert a price of 100000000.00                           | Decimals return exactly; the instant is the same moment in UTC; the oversize price is rejected as out of range                            | I         |

**Concurrency.** Every test here ends by running the invariant checker (I1 to I5, Section 7.9). Requests are fired together with `Promise.all` against the in-process app and a real database. Pool size is set at least as large as the number of parallel requests, so a failure means a logic fault, not pool starvation. These files run serially.

| **ID** | **Scenario**                        | **Initial conditions**                         | **Input**                                                                                                                                          | **Expected result**                                                                                                                                       | **Level** |
|--------|-------------------------------------|------------------------------------------------|----------------------------------------------------------------------------------------------------------------------------------------------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------|-----------|
| CON-01 | Two buyers, last seat               | E-LAST; Asha and Ben logged in                 | Both book 1 ticket at the same moment                                                                                                              | Exactly one 201 and one 409 `SOLD_OUT`; seats 0; exactly one booking                                                                                      | I         |
| CON-02 | Demand exceeds supply               | E-OPEN with 10 seats; 20 registered users      | \(a\) 20 parallel bookings of 1 ticket; (b) afresh, 5 parallel bookings of 4 tickets                                                               | \(a\) Exactly 10 succeed and 10 fail with 409, seats 0, confirmed tickets sum to 10; (b) at most 2 succeed and seats are never negative; no 500 in either | I         |
| CON-03 | Double cancel race                  | Asha's confirmed booking of 3 tickets; seats 7 | Two cancels at the same moment                                                                                                                     | One 200 and one 409 `ALREADY_CANCELLED`; seats 10, raised once                                                                                            | I         |
| CON-04 | Add-seats during bookings           | E-OPEN with 10 seats                           | 10 single-ticket bookings and one add-seats of 50, all together                                                                                    | Every call succeeds; `seatsAvailable` 50 and `totalSeats` 60                                                                                              | I         |
| CON-05 | Interleaved books and cancels       | E-OPEN with 10 seats; 5 users                  | Each user books 1 then cancels it, ten rounds, all users in parallel                                                                               | No 500, no timeout, no deadlock error; invariants hold; every cancelled booking returned its seat exactly once                                            | I         |
| CON-06 | Conservation under random sequences | Three events; five users                       | A seeded pseudo-random sequence of 200 operations (book, cancel, add-seats, price update), run in parallel batches; the seed is printed on failure | After every batch, I1 to I5 hold for every event; rerunning with the same seed reproduces any failure                                                     | I         |
| CON-07 | Price change during bookings        | E-OPEN at 100.00                               | 10 bookings and one price update to 150.00, together                                                                                               | Every booking's `unitPrice` is exactly 100.00 or exactly 150.00 and its `totalPrice` equals `unitPrice` times `tickets`                                   | I         |
| CON-08 | Same email registered twice at once | No such user                                   | Two registrations of one email, one in different case                                                                                              | One 201 and one 409 `EMAIL_TAKEN`; one row                                                                                                                | I         |
| CON-09 | 100 concurrent buyers, 1 remaining seat | E-LAST (`seatsAvailable = 1`); 100 registered users | (a) 100 parallel bookings of 1 ticket via `Promise.all`; (b) afresh on E-LAST, 100 parallel bookings of 2 tickets                                | (a) Exactly 1 succeeds (`201`) and 99 fail (`409 SOLD_OUT`), 0 fail with `500`, `seatsAvailable` 0, 1 confirmed booking; (b) 0 succeed and 100 fail (`409 INSUFFICIENT_SEATS`), `seatsAvailable` 1; invariants I1 to I5 hold | I         |

**Frontend behaviour.** Level F tests run in Vitest with React Testing Library. MSW stands in for the API and fake timers freeze "now". **F-first** marks the rows written test-first with RED and GREEN commits (Section 8.4); plain **F** rows are written alongside or just after the component, and the README says which is which.

| **ID** | **Scenario**                          | **Initial conditions**                                                                               | **Input**                                                                                                       | **Expected result**                                                                                                                                                                                              | **Level** |
|--------|---------------------------------------|------------------------------------------------------------------------------------------------------|-----------------------------------------------------------------------------------------------------------------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|-----------|
| UI-01  | Register form validation              | Register page                                                                                        | Empty name; malformed email; 7-character password; password over 72 bytes                                       | Each field shows its message and nothing is sent to the API                                                                                                                                                      | F         |
| UI-02  | Register succeeds                     | API accepts registration and login                                                                   | Valid name, email, password                                                                                     | Register is called, then login (Q-11); the user lands on the dashboard                                                                                                                                           | F         |
| UI-03  | Register server error                 | API answers 409 `EMAIL_TAKEN`                                                                        | Submit a valid form                                                                                             | The message appears on the email field; the form keeps the typed values                                                                                                                                          | F         |
| UI-04  | Login success and failure             | API stubbed both ways                                                                                | Correct credentials; wrong credentials                                                                          | Success: token saved, navigation shows the user's name, dashboard shown. Failure: one generic message, no token saved                                                                                            | F-first   |
| UI-05  | Auth guard and session                | No session; then a stored valid session; then an API 401                                             | Open `/bookings` signed out; reload signed in; any call answering 401; press Logout                             | Signed out: redirect to login. Reload keeps the session. A 401 clears the session and returns to login with a "session expired" note. Logout clears the token and all cached data                                | F-first   |
| UI-06  | Dashboard states                      | Events API stubbed                                                                                   | Loading; two events; empty list; server error                                                                   | Skeleton; cards with name, venue, category, local date and time with zone label, price in INR, seats left; empty-state message; error message with a Retry button that works                                     | F         |
| UI-07  | Search and filter                     | Dashboard loaded                                                                                     | Type a name; pick a category; set a price range; set a date range; clear all; enter a minimum above the maximum | The request carries exactly the chosen parameters (Q-13); results replace the list; "Clear" restores the full list; the invalid range is blocked with a message and sends nothing; no-match shows an empty state | F         |
| UI-08  | Book button opens the dialog          | An event with seats, in the future                                                                   | Click Book                                                                                                      | A dialog opens showing the event, a ticket stepper starting at 1, the unit price and the total                                                                                                                   | F         |
| UI-09  | Sold-out event                        | Event with 0 seats                                                                                   | Render the card                                                                                                 | The Book button is disabled and labelled "Sold out"; it cannot be activated by keyboard or click                                                                                                                 | F-first   |
| UI-10  | Started event                         | Frozen clock; event starting exactly now, and another a second ahead                                 | Render both                                                                                                     | The first is disabled and labelled "Started"; the second is enabled. With the page open, the first disables once the clock passes its start                                                                      | F-first   |
| UI-11  | Ticket stepper limits and total       | Event with 5 seats at 19.99                                                                          | Press minus at 1; press plus past 5; type 0, 2.5 and "abc"; choose 3                                            | The value never goes below 1 or above 5; invalid typing disables Confirm; the total shows 59.97 exactly                                                                                                          | F-first   |
| UI-12  | Booking succeeds                      | API stubbed to accept                                                                                | Choose 2 and confirm                                                                                            | `{ "tickets": 2 }` is sent; the dialog closes; a success message appears; the seat count on the card and My Bookings both refresh; Confirm is disabled while the request is pending                              | F         |
| UI-13  | Booking rejected by the server        | API answers 409 `INSUFFICIENT_SEATS` with 3 available; then 409 `SOLD_OUT`; then 409 `EVENT_STARTED` | Confirm each in turn                                                                                            | A clear message each time; the stepper maximum drops to 3 in the first case; the card refreshes to its sold-out or started state in the others                                                                   | F         |
| UI-14  | My Bookings list                      | API returns three bookings, newest first                                                             | Open the page; then with none                                                                                   | Rows show event name, code, date, tickets, total, a status badge and the booking time; an empty state with a link to the dashboard                                                                               | F         |
| UI-15  | Cancel button visibility              | One cancelled booking; one confirmed on a started event; one confirmed with `canCancel` true         | Render the list                                                                                                 | Only the third shows Cancel                                                                                                                                                                                      | F-first   |
| UI-16  | Cancel flow                           | Cancellable booking                                                                                  | Click Cancel; confirm in the dialog; then repeat with the API answering 409 `ALREADY_CANCELLED`                 | A confirmation dialog appears first; on success the row shows Cancelled and loses its button; on 409 a message appears and the list refreshes                                                                    | F         |
| UI-17  | Admin guard and role-aware navigation | A user session; an admin session                                                                     | Look at the navigation; open `/admin` directly                                                                  | The user sees no Admin link and is redirected away from `/admin`; the admin sees the link and the page                                                                                                           | F-first   |
| UI-18  | Create event form                     | Admin on `/admin`                                                                                    | Invalid code, price, seats and date; then a valid form; then API answering 409 `EVENT_CODE_TAKEN`               | Field messages for each invalid input; success adds the event and closes the form; the 409 message appears on the code field                                                                                     | F         |
| UI-19  | Update event form                     | Admin; an existing event                                                                             | Open Edit; change the name; try to edit seats                                                                   | The form is prefilled; seat counts are shown read-only with a pointer to Add seats; saving sends no seat fields; a 409 on code shows on the code field                                                           | F         |
| UI-20  | Delete event                          | Admin; one event without bookings, one with                                                          | Click Delete on each and confirm                                                                                | A confirmation dialog first; the first is removed from the list; the second shows the `EVENT_HAS_BOOKINGS` message and stays                                                                                     | F         |
| UI-21  | Add seats form                        | Admin; a sold-out event                                                                              | Enter 0, 1.5, then 50                                                                                           | Invalid values are blocked; 50 sends `{ "seats": 50 }`; the event's counts update and its Book button becomes enabled on the dashboard                                                                           | F         |

### 8.8 Test inventory and coverage check

| **Group**                  | **Tests** | **Unit** | **Integration** | **Frontend** |
|----------------------------|-----------|----------|-----------------|--------------|
| Authentication (AUTH)      | 14        | 4        | 10              | 0            |
| Authorization (AUTHZ)      | 11        | 1        | 10              | 0            |
| Events (EVT)               | 27        | 7        | 20              | 0            |
| Search (SRCH)              | 15        | 0        | 15              | 0            |
| Booking (BK)               | 17        | 3        | 14              | 0            |
| My bookings (MB)           | 8         | 0        | 8               | 0            |
| Cancellation (CAN)         | 12        | 1        | 11              | 0            |
| Database constraints (DBC) | 7         | 0        | 7               | 0            |
| Concurrency (CON)          | 9         | 0        | 9               | 0            |
| Frontend behaviour (UI)    | 21        | 0        | 0               | 21           |
| **Total**                  | **141**   | **16**   | **104**         | **21**       |

Every test ID quoted in Sections 2 and 7 now has a row above. A script cross-checks this before each review: it extracts every `XXX-nn` test reference from the "Verified by" and "Test" columns and the slice table, and fails if any is undefined or any defined test is referenced nowhere. It is part of the Section 13 pre-submission audit.

## 9. Frontend design

The frontend is a Vite-built React single-page app that talks only to the REST API in Section 6. It covers FE-01 to FE-08. Its design goal is that every state a reviewer can reach (sold out, started, cancelled, empty, loading, failed, waking up) looks deliberate.

### 9.1 Stack and conventions

| **Concern**          | **Choice**                                                                             | **Reason**                                                                                                              |
|----------------------|----------------------------------------------------------------------------------------|-------------------------------------------------------------------------------------------------------------------------|
| Build and dev server | Vite                                                                                   | Standard for React; fast test and build cycle                                                                           |
| UI                   | React with TypeScript in strict mode                                                   | Mandated by the PDF; types mirror the API's DTOs                                                                        |
| Styling              | Tailwind CSS 4 through its Vite plugin; design tokens declared once in the theme layer | Mandated by the PDF; tokens keep the look consistent. Fallback: Tailwind 3.4 if the plugin misbehaves on Friday's spike |
| Routing              | React Router, declarative routes with two guard components                             | Small, well known                                                                                                       |
| Server state         | TanStack Query                                                                         | Loading, error, retry and cache invalidation without hand-written effects                                               |
| Dialogs              | Radix Dialog                                                                           | Accessible focus trap and escape handling that works under jsdom (Section 3, pitfall 5)                                 |
| Forms                | Controlled inputs and pure validator functions                                         | No form library; the validators are unit-testable and mirror the server rules                                           |
| Dates and money      | Browser `Intl` APIs only                                                               | No date library; INR formatting with Indian digit grouping (Q-10) and local time with a zone label (Q-18)               |
| Icons                | A handful of inline SVGs                                                               | Avoids one more dependency                                                                                              |
| Tests                | Vitest, React Testing Library, `user-event`, MSW                                       | Selected stack plus the mock layer (Section 8.2)                                                                        |

Out of scope, and listed as such in the README: dark mode, pagination, calendar export, internationalisation.

### 9.2 Folder structure

    frontend/src/
      api/          typed client, error mapping, DTO types, one file per resource
      features/
        auth/       login and register pages, session context, guards
        events/     dashboard, filter bar, event card, book dialog
        bookings/   My Bookings page, booking row, cancel dialog
        admin/      events console, event form dialog, add-seats dialog
      components/   Button, Input, Select, Badge, Dialog wrapper, Toast, Skeleton,
                    EmptyState, ErrorState, ServerWakeBanner
      lib/          money, dates, validators, bookability, useNow
      test/         MSW handlers, render helper with providers, fixtures

### 9.3 Routes and guards

| **Path**              | **Page**                              | **Guard**   | **Notes**                             |
|-----------------------|---------------------------------------|-------------|---------------------------------------|
| `/login`, `/register` | Auth forms                            | Guests only | A signed-in user is redirected to `/` |
| `/`                   | Dashboard: filter bar and event cards | Signed in   | Book buttons live here                |
| `/bookings`           | My Bookings                           | Signed in   | Cancel buttons live here              |
| `/admin`              | Admin events console                  | Admin role  | Add, edit, delete, add seats          |
| anything else         | Not found page                        | None        | Link back to `/`                      |

The role comes from the signed-in user object returned by login. The guard is a convenience for navigation; the server's `authorize` middleware is the real protection (AUTHZ-06, AUTHZ-07).

### 9.4 Screens

| **Screen**      | **Content**                                                                                                                                                                                       | **States that must look right**                               | **API calls**                                                                                 | **Tests**      |
|-----------------|---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|---------------------------------------------------------------|-----------------------------------------------------------------------------------------------|----------------|
| Login, Register | Two forms with inline field messages and a link between them                                                                                                                                      | Validation errors, server errors, submitting                  | `POST /api/auth/register`, `POST /api/auth/login`                                             | UI-01 to UI-04 |
| Dashboard       | Heading, filter bar, responsive grid of event cards. A card shows name, category badge, venue, local date and time, price, seats left, and a Book button. "Few seats left" appears at 5 or fewer. | Loading skeletons, empty, error with Retry, sold out, started | `GET /api/events`, `GET /api/events/search`                                                   | UI-06 to UI-08 |
| Book dialog     | Event summary, ticket stepper, unit price, live total, Confirm and Cancel                                                                                                                         | Pending, success, each 409                                    | `POST /api/events/:id/book`                                                                   | UI-08 to UI-13 |
| My Bookings     | Cards on narrow screens, a table from 768 px up; status badge; Cancel button only when `canCancel` is true                                                                                        | Empty, loading, error, cancelled, started                     | `GET /api/bookings/me`, `POST /api/bookings/:id/cancel`                                       | UI-14 to UI-16 |
| Admin console   | Events table with an "include started events" switch (Q-19), and Add, Edit, Delete and Add seats actions opening dialogs                                                                          | Empty, validation errors, 409 messages, confirmations         | `GET /api/events/search`, `POST`, `PUT`, `DELETE` on events, `POST /api/events/:id/add-seats` | UI-17 to UI-21 |

### 9.5 Session handling and the API client

- **Storage.** The token and the user object are kept in `localStorage` and mirrored in an auth context, so a reload keeps the session (Q-21). Decision D-08 records the trade-off: script injection could read the token, which is accepted for this scope and mitigated by React's output escaping and Helmet's headers.
- **Expiry.** The client reads the token's `exp` claim (decoding only, never trusting it) to drop an expired session on load. Any 401 clears the session and returns to login with a "session expired" note.
- **Error mapping.** The client unwraps the Section 4.6 envelope into one `ApiError` with status, code, message and field details. Components branch on `code`, never on message text.
- **Retries.** A failed GET is retried once. **Mutations are never retried automatically**, because a retried booking could book twice (BK-15 permits repeat bookings). Buttons disable while a mutation is pending to stop double clicks.
- **Cold starts.** The free Render service can take about a minute to wake (Section 12). If any request is still pending after about four seconds, a `ServerWakeBanner` explains the wait; the request timeout is 60 seconds.

### 9.6 Cache keys and invalidation

| **Action**                              | **Invalidates**                                     |
|-----------------------------------------|-----------------------------------------------------|
| Book                                    | Event list and search results; My Bookings          |
| Cancel                                  | Event list and search results; My Bookings          |
| Create, update, delete event; add seats | Event list and search results (dashboard and admin) |
| Login or logout                         | The whole cache                                     |

### 9.7 Business display rules, kept in pure functions

- `bookability(event, now)` returns `available`, `sold-out` or `started`, with started checked first, matching the server's precedence. A `useNow` hook ticks every 30 seconds so a card disables itself if the event starts while the page is open (UI-10).
- Cancel visibility trusts the server's `canCancel`. If the event starts after the list was fetched, the server's 409 `EVENT_STARTED` is shown and the list refreshes (UI-16).
- Money for the dialog total is computed in whole paise (integer arithmetic) and then formatted, so 19.99 times 3 shows 59.97 (UI-11).
- The ticket stepper's upper bound is `seatsAvailable`, and drops to the server-reported figure after a 409 `INSUFFICIENT_SEATS`. No other cap exists (Q-14).

### 9.8 Visual design

| **Aspect**      | **Decision**                                                                                                                                                                                                   |
|-----------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Palette         | Indigo primary, slate neutrals, emerald for success, rose for danger and sold-out, amber for "few seats left". Four category badge colours, each also labelled in text, so colour never carries meaning alone. |
| Typography      | System font stack with a clear scale: page title, section title, card title, body, caption. No web-font request.                                                                                               |
| Shape and space | 4 px spacing grid, 12 px card radius, one subtle shadow level, generous card padding                                                                                                                           |
| Motion          | 150 ms transitions on hover, focus and dialog open; disabled under `prefers-reduced-motion`                                                                                                                    |
| Layout          | Dashboard grid: one column below 640 px, two from 768 px, three from 1280 px. The filter bar collapses into a "Filters" disclosure on phones. Admin table becomes cards on phones.                             |
| Navigation      | Top bar with brand, Events, My Bookings, Admin (admins only), the user's name and Logout; a menu button below 768 px                                                                                           |
| Feedback        | Toasts for success; inline messages for field errors; dialogs for confirmations; skeletons rather than spinners for lists                                                                                      |

### 9.9 Accessibility and responsiveness checks

- Every input has a visible label; errors are tied to inputs with `aria-describedby` and announced through a live region.
- All actions work by keyboard; dialogs trap focus and return it on close (Radix); disabled Book buttons carry a text reason ("Sold out", "Started"), not just a grey style.
- Text contrast is checked against the tokens once, when the palette is fixed, not per component.
- Manual responsive check at 375, 768 and 1280 px on every screen before the freeze; the screenshots in Section 13 are taken at the same widths.

### 9.10 Frontend TDD plan

The order follows Section 8.4. Test-first (RED then GREEN): `bookability`, the validators, the session context and guards (UI-05, UI-17), the Book button states and stepper (UI-09 to UI-11), Cancel visibility (UI-15), and login (UI-04). Written alongside the component: pages, forms, filter bar, dialogs and layout. Shared MSW handlers live in `src/test/`; "now" is frozen with fake timers. The coverage threshold is 70% (Section 8.5).

## 10. Git workflow, commit strategy and CI

The commit history is a deliverable (GT-01, TS-02, AI-01). This section fixes how it is produced so it reads as a narrated, test-first journey and cannot be accused of being tidied up afterwards.

### 10.1 Repository layout

    /
      backend/              Express API: src/, prisma/, tests/, own package.json and lockfile
      frontend/             React app: src/, own package.json and lockfile
      docs/
        planning/           this document
        decisions/          five short decision records (RC-04)
        test-report/        generated, never hand-edited
        screenshots/        README images
        ai-log.md           running AI usage log (Section 11)
      prompts/              unedited AI chat exports only (Section 11)
      .github/workflows/    backend.yml, frontend.yml
      docker-compose.yml    local PostgreSQL (RC-02)
      .gitmessage           commit template with the AI trailer pre-filled
      README.md

### 10.2 Branching and history rules

| **Rule**                                                                           | **Reason**                                                                                     |
|------------------------------------------------------------------------------------|------------------------------------------------------------------------------------------------|
| Work on `main`, in small commits, with no feature branches and no squash merges    | One branch keeps the RED, GREEN and REFACTOR sequence visible in `git log --oneline --reverse` |
| Never rebase, amend, squash, force-push or back-date a commit that has been pushed | The PDF asks for a narrated journey; rewriting it is the quickest way to lose trust            |
| A mistake is fixed by a new commit that says so                                    | A visible correction is evidence of honest process                                             |
| Push to a private GitHub repository at the end of every work block                 | Protects against laptop failure (risk R-13) and starts CI history                              |
| The repository becomes public (or is bundled) only at submission                   | Section 13.6                                                                                   |

### 10.3 Commit message convention

Format: `type(scope): TAG - behaviour`, where `type` is `test`, `feat`, `fix`, `refactor`, `chore`, `docs` or `ci`; `scope` is a module or area (`auth`, `events`, `bookings`, `search`, `db`, `ui-dashboard`); and `TAG` is `RED` or `GREEN` for behaviour work.

| **Commit kind** | **Subject example**                                                        | **Body must contain**                                                                                                |
|-----------------|----------------------------------------------------------------------------|----------------------------------------------------------------------------------------------------------------------|
| RED             | `test(bookings): RED - reject booking when tickets exceed seats available` | The matrix ID (BK-06) and the real failure line; "stub intentionally does nothing" when a stub was needed to compile |
| GREEN           | `feat(bookings): GREEN - reject booking above seats available`             | The matrix ID; what the minimal change was; "full suite passes"                                                      |
| REFACTOR        | `refactor(bookings): move seat reservation into the repository`            | What moved and why; only when something changed                                                                      |
| Setup           | `chore(backend): configure Vitest with the v8 coverage provider`           | One line of why                                                                                                      |

Setup commits (tooling, scaffolding, configuration) are labelled `chore` and are not claimed as TDD. Behaviour is never committed without its test in the same or an earlier commit.

**AI trailer.** The PDF's required shape is a body, then two empty lines, then the trailer. The `.gitmessage` template has both blank lines and the trailer already in place:

    test(bookings): RED - reject booking when tickets exceed seats available

    Matrix BK-06. Fails as expected: received 201, expected 409.
    Used an AI assistant to draft the test from the matrix row; I ran it
    and confirmed it fails for the right reason before committing.


    Co-authored-by: Claude <noreply@anthropic.com>

The default is to keep the trailer, because an AI assistant is in nearly every step. For a commit made with no AI involvement, delete the trailer; a trailer should never be claimed where none applies. The identity in the trailer is decision D-19.

### 10.4 Granularity and expected volume

One matrix row is one behaviour and, normally, one RED and one GREEN commit. Rows that exercise a single behaviour with several inputs (BK-08's eight invalid values, EVT-24's five) share one pair. Expect 150 to 250 commits. Never write all the tests first and the code afterwards (Section 8.1).

### 10.5 What not to automate

- **No pre-commit hook that runs tests.** It would block RED commits, which must fail.
- **No hook that rewrites commit messages.** The template is a convenience; the author writes the message.
- Lint, type-check and tests run in CI and locally on demand, never as a gate on committing.

### 10.6 Continuous integration

| **Workflow**   | **Trigger**           | **Steps**                                                                                                                                                                                                                                                                            |
|----------------|-----------------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| `backend.yml`  | Push and pull request | Check out; set up Node from `.nvmrc`; start a PostgreSQL service container; install from the lockfile; generate the Prisma client; apply migrations; lint; type-check; run tests with coverage and the thresholds of Section 8.5; upload the coverage and test report as an artifact |
| `frontend.yml` | Push and pull request | Check out; set up Node; install; lint; type-check; run tests with coverage; build                                                                                                                                                                                                    |

RED commits will show a failing run on purpose. The README says so in one sentence and links to the pattern, because a red RED commit followed by a green GREEN commit is the evidence. A status badge for the latest run on `main` goes at the top of the README.

### 10.7 Definition of done for a slice

A slice from Section 8.3 is done when every row in its test range is green, the invariant checker passes for slices that touch seats (including `CON-09` 100-request concurrency verification in S10), lint and type-check are clean, the coverage thresholds hold, new public functions have meaningful comments, any assumption it relied on is in a decision record or Section 15, and the AI log has an entry for the work.

### 10.8 First-commit protocol

1.  Confirm the time the assessment email arrived (Q-15) and write it in the AI log. The first commit must be later than that.
2.  Create a new, empty repository. Do not fork or copy any earlier project, including any earlier Incubyte kata.
3.  First commit: this planning document under `docs/planning/`, the `.gitmessage` template, an empty README stub and the planning sessions' exports in `prompts/`. It carries the AI trailer. Whether to commit the plan and planning exports at all is decision D-26.
4.  Second commit onward: tooling, then Slice S0.

## 11. AI usage and transparency

This is a pass/fail gate (Tier 0). The PDF encourages AI use and punishes concealment: summarised or edited history "may lead to immediate rejection". The plan therefore treats every AI session, including the planning sessions that produced this document, as something to record exactly.

### 11.1 What the PDF requires

| **\#** | **Obligation (PDF wording, shortened)**                                                                                                                                                                                                                                                                                      | **Plan ID** | **Where handled**   |
|--------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|-------------|---------------------|
| 1      | Add the AI as co-author on every commit where an AI tool was used, using the trailer format shown                                                                                                                                                                                                                            | AI-01       | 10.3; audit in 11.7 |
| 2      | A README section titled "My AI Usage" covering the tools used, how they were used, and your reflection on the impact                                                                                                                                                                                                         | AI-02       | 11.5                |
| 3      | Be ready to discuss AI usage in detail at the interview                                                                                                                                                                                                                                                                      | AI-03       | 11.6                |
| 4      | Put the chat history in `prompts/` at the repository root, exactly as the tool exports or saves it, or as public share links; every session; no summarising, editing or converting; credentials, personal information and local file paths may be redacted; if a tool cannot export, paste a complete copy and name the tool | AI-04       | 11.2 to 11.4        |

### 11.2 Sessions that must be captured

"Every session you used on this assessment" includes the planning work, not only coding.

| **Session** | **What it is**                                                                                                                | **When to capture**                                                                                           |
|-------------|-------------------------------------------------------------------------------------------------------------------------------|---------------------------------------------------------------------------------------------------------------|
| S-0         | The first planning conversation on the previous Claude account, which produced revision 1 of this document                    | **Now**, before anything else. That account has hit its usage limit; do not wait until access becomes harder. |
| S-1         | This conversation: PDF verification and revision 2                                                                            | When revision 2 is final and the senior-engineer review has been requested                                    |
| S-2 onward  | Every implementation, debugging, test-writing and README session, in any AI tool (chat, editor assistant, command-line agent) | At the end of each work block                                                                                 |
| S-R         | Any session used to respond to the senior engineer's review                                                                   | After the review                                                                                              |

If a different tool is used for one prompt (an editor autocomplete, a quick question in another chatbot), that is a session too. Record it in the AI log (11.4) and export it, or use the paste fallback and name the tool.

### 11.3 How to capture, exactly

1.  **Export in the tool's own format, untouched.** For a chat tool, use its export or its public share link, whichever the PDF allows. Check the tool's current export options at capture time rather than assuming. A public share link shows the conversation as it was when the link was created, so create it after the last message of the session and create a new link if the session continues.
2.  **Prefer per-conversation exports over a whole-account data export.** A whole-account export would include unrelated conversations. A per-conversation export or share link is the right unit for "every session on this assessment".
3.  **Keep both where possible.** Save the share link in a text file in `prompts/` and a saved copy of the conversation as the tool produced it. If a share link is the only option, its text file holds one link per session.
4.  **File naming.** `NN-tool-YYYY-MM-DD-short-topic.ext`, where `NN` orders sessions and the extension is whatever the tool produced (`.md`, `.json`, `.jsonl`, `.txt`). The name is the only thing you add.
5.  **Never open an export in an editor and save it.** Not to fix formatting, not to trim, not to convert to Markdown. If an export must be converted to be readable, keep the original and do not commit the conversion.
6.  **Redaction.** Only credentials, personal information and local file paths may be redacted, and only by replacing them with a visible marker such as `[REDACTED]`. Keep a note of what was redacted and why in the AI log, not inside the export. Never paste secrets into a prompt in the first place.
7.  **Commit** `prompts/` **files in the same work block they come from**, with the AI trailer on that commit, so the history shows the log growing as the project does.
8.  **Tools that cannot export.** Paste a complete copy of the whole conversation into a file in `prompts/`, name the tool in the file name, and note this in the AI log.

### 11.4 The AI log (`docs/ai-log.md`)

A short running log, kept outside `prompts/` so that `prompts/` holds only raw history. One entry per session:

| **Field**                    | **Content**                                                                |
|------------------------------|----------------------------------------------------------------------------|
| Session and date             | S-number, date, tool and version or model name                             |
| Purpose                      | What you asked the tool to do (planning, test drafting, debugging, README) |
| What it produced             | Tests, code, text; which commits it touched                                |
| What you changed or rejected | Corrections, wrong suggestions, things you rewrote                         |
| Verification                 | How you checked it (ran the test, read the SQL, compared with the PDF)     |
| Redactions                   | Anything removed from the export and why                                   |

The log feeds the README section and the interview. Real examples of where the AI was wrong, and how you caught it, are worth more than general statements.

### 11.5 The README section "My AI Usage"

The title is exactly **My AI Usage**. Contents, in order:

1.  **Tools used.** Every tool, with versions or model names where known.
2.  **How each was used,** by phase: planning and requirements analysis; test drafting from the matrix; implementation; debugging; refactoring; documentation. Say what you did yourself in each phase.
3.  **How the workflow kept you in control.** You read every generated test, ran it, and confirmed it failed for the right reason before committing; every generated implementation was read before commit; assumptions were recorded and sent for human review.
4.  **Reflection on impact.** Speed gained, mistakes the AI made, what you learned, what you would do differently, and the limits you set. Write this last, from the log, in your own words.
5.  **Where to look.** A pointer to `prompts/` and to the commit trailers.

### 11.6 Interview preparation

Keep a one-page crib sheet, written by you from the log, answering:

| **Likely question**                                                | **Where the answer lives**                                 |
|--------------------------------------------------------------------|------------------------------------------------------------|
| Why one conditional `UPDATE` rather than a read-then-write?        | Section 7.1 and 7.2; tests CON-01 and CON-02               |
| How do you know the tests actually test something?                 | Section 8.5 mutation check; RED commits with real failures |
| What did the AI get wrong, and how did you notice?                 | AI log entries                                             |
| Which decisions did you take yourself and which did you hand over? | Section 15                                                 |
| What would you change with another week?                           | README "out of scope" list and Section 2.12                |
| Walk me through one RED, GREEN, REFACTOR triple                    | `git log --oneline --reverse` around the booking slice     |
| How does the system behave under two admins editing at once?       | Section 7.1, R2 and R5                                     |

You must be able to explain any line in the repository. Code you cannot explain should not be committed.

### 11.7 Compliance audit (run before every push to the submission branch and once at the end)

| **Check**            | **How**                                                                      | **Pass**                                                                        |
|----------------------|------------------------------------------------------------------------------|---------------------------------------------------------------------------------|
| Trailers present     | List the commits whose message lacks a `Co-authored-by` line                 | The commits listed are exactly those made without AI, and each can be explained |
| Trailer format       | Inspect a sample of commit bodies                                            | Two empty lines before the trailer; name and address match D-19                 |
| Sessions complete    | Compare the AI log's session list against the files in `prompts/`            | One-to-one                                                                      |
| Exports untouched    | Compare file sizes and a spot-checked passage against the source export      | Identical                                                                       |
| Nothing converted    | Look for conversions (for example Markdown rendered from JSON) in `prompts/` | None committed                                                                  |
| Redactions disclosed | Search `prompts/` for the redaction marker and match each to a log note      | Every marker explained                                                          |
| No secrets           | Search the repository and `prompts/` for tokens, passwords and local paths   | None                                                                            |
| README section       | Heading text, three required contents present                                | Matches 11.5                                                                    |

### 11.8 Risks specific to AI transparency

| **Risk**                                                                          | **Mitigation**                                                                              |
|-----------------------------------------------------------------------------------|---------------------------------------------------------------------------------------------|
| A session is forgotten                                                            | Export at the end of each block; the 11.7 comparison catches gaps                           |
| An export is edited by accident                                                   | Treat `prompts/` as write-once; review `git diff` on it before each commit                  |
| The AI account runs out of allowance mid-session (this has already happened once) | Export before long sessions; keep this document as the handover; do not rely on one account |
| A trailer is forgotten                                                            | The template pre-fills it; the 11.7 audit lists any commit without one                      |
| Over-claiming or under-claiming AI help                                           | The log and README describe what actually happened                                          |

## 12. Deployment

Deployment is the optional "brownie" item (OP-01) and is attempted only after every mandatory item and the Section 13 audit pass. The local run (Docker Compose plus two npm commands) remains the primary path in the README.

### 12.1 Topology

    flowchart LR
      GH["GitHub repository"] -->|"CI on push"| CI["GitHub Actions"]
      GH -->|"deploys frontend/"| V["Vercel: React SPA"]
      GH -->|"deploys backend/"| R["Render: Express API"]
      U["Browser"] -->|"HTTPS"| V
      U -->|"HTTPS, JSON, Bearer token"| R
      R -->|"Prisma, pooled connection"| N[("Neon PostgreSQL")]
      R -.->|"migrations, direct connection"| N

### 12.2 Platform facts that shape the design

Checked against the platforms' own documentation in December 2026; re-check before relying on them.

| **Platform**             | **Fact**                                                                                                                                                                                                                                                                                   | **Consequence**                                                                                        |
|--------------------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|--------------------------------------------------------------------------------------------------------|
| Render, free web service | Spins down after 15 minutes without inbound traffic; the next request takes about a minute to wake it ([Render: free instances](https://render.com/docs/free))                                                                                                                             | The first request after idle is slow; the UI shows the wake banner (9.5). Keep-alive is decision D-22. |
| Render, free web service | Local filesystem is lost on restart or redeploy; 750 free instance hours per month; Render may restart a free service at any time ([Render: free instances](https://render.com/docs/free))                                                                                                 | No file storage; one service running all month fits the 750 hours                                      |
| Neon, free plan          | Compute scales to zero after 5 minutes of inactivity and cannot be turned off; it resumes within a few hundred milliseconds on the next connection; 1 GB storage and 100 compute-hours per project per month ([Neon: free plan limits](https://neon.com/faqs/free-plan-limits-and-quotas)) | The first query after a quiet spell is slower; a longer connect timeout helps (Section 3, pitfall 6)   |
| Neon with Prisma 7       | Neon's guide gives a pooled URL for the app and a direct URL for the CLI, and installs Prisma and its adapter at one pinned major version ([Neon: Prisma guide](https://neon.com/docs/guides/prisma-migrate))                                                                              | Two connection strings; both major versions pinned (D-03)                                              |
| Vercel                   | A static SPA needs a rewrite so deep links such as `/bookings` serve `index.html`; environment variables used by Vite are baked in at build time                                                                                                                                           | A rewrite rule is part of the frontend deployment; changing the API URL needs a rebuild                |

### 12.3 Environment variables

No secret is ever committed. `.env.example` files list every name with a harmless placeholder.

| **Variable**                                  | **Where**            | **Purpose**                                                                  |
|-----------------------------------------------|----------------------|------------------------------------------------------------------------------|
| `DATABASE_URL`                                | Backend (Render)     | Pooled Neon connection used by the running API                               |
| `DIRECT_URL`                                  | Backend build and CI | Direct Neon connection used only by migrations                               |
| `JWT_SECRET`                                  | Backend              | HS256 signing secret, long and random, different from local                  |
| `JWT_EXPIRES_IN`                              | Backend              | Token lifetime, `24h`                                                        |
| `CORS_ORIGIN`                                 | Backend              | Exact origin of the deployed frontend; comma-separated list if more than one |
| `NODE_ENV`, `LOG_LEVEL`                       | Backend              | Environment mode and log verbosity                                           |
| `PORT`                                        | Backend              | Supplied by Render; the app listens on it and on all interfaces              |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | Seed script only     | Demo admin account (Q-01)                                                    |
| `VITE_API_BASE_URL`                           | Frontend (Vercel)    | Base URL of the API                                                          |

The backend validates its environment at start-up (Slice S0) and refuses to boot with a missing or weak `JWT_SECRET` in production.

### 12.4 Service settings

| **Service** | **Settings**                                                                                                                                                                                                                                                                                                                                                                 |
|-------------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Neon        | One project and one database for production; a separate branch or database for integration tests; copy both the pooled and direct strings                                                                                                                                                                                                                                    |
| Render      | Root directory `backend`; build installs, generates the Prisma client, compiles TypeScript and applies migrations with the direct URL (decision D-22); start runs the compiled server; health check path `/api/health`; Node version set to the repository's pinned version; automatic deploys set to follow passing CI if the setting is offered, otherwise deploy manually |
| Vercel      | Root directory `frontend`; Vite preset; production branch `main`; the single rewrite to `index.html`; `VITE_API_BASE_URL` set to the Render URL                                                                                                                                                                                                                              |
| GitHub      | Secrets only for CI database credentials if a Neon branch is used for tests; the PostgreSQL service container needs none                                                                                                                                                                                                                                                     |

### 12.5 CORS and security on the deployed system

The API allows exactly the deployed frontend origin from `CORS_ORIGIN`. Preview deployment origins are not allowed unless listed. Helmet's defaults apply. Passwords are bcrypt hashes. The production seed uses a strong admin password that appears only in the platform's environment settings and in the private note you give the reviewer, if any. The README lists demo user credentials only for the demo accounts created by the seed.

### 12.6 Keep-alive and cold-start policy (decision D-22)

Option A (recommended): no scheduled pinging. The README states the cold start, the UI shows the wake banner, and a one-minute wait on first load is documented. Option B: an external scheduler calls `/api/health` (which never touches the database) at under 15-minute intervals during the review window only, and the README discloses this. `/api/health/ready` is never used for pings because it would wake Neon each time.

### 12.7 Production seed

The seed script is idempotent. It creates the demo admin from the environment, two demo users and the events of Section 5.8: a normal upcoming event, a sold-out event, a started event, and a spread of categories and prices, plus a few bookings. It runs once after the first migration, from your machine against the direct URL.

### 12.8 Production smoke script

A manual checklist, run after every production deploy, with the results copied into the README's deployment note.

| **ID** | **Check**                                                             | **Pass**                                                 |
|--------|-----------------------------------------------------------------------|----------------------------------------------------------|
| M-01   | `GET /api/health`                                                     | 200 with `status: ok`                                    |
| M-02   | `GET /api/health/ready`                                               | 200 (database reachable)                                 |
| M-03   | Register a new user in the UI                                         | Lands on the dashboard                                   |
| M-04   | Log in as the demo admin                                              | Admin link visible                                       |
| M-05   | Dashboard shows seeded events including the sold-out and started ones | Both show disabled Book buttons with labels              |
| M-06   | Search by name, category and price range                              | Results match the filters                                |
| M-07   | Book 2 tickets as the new user                                        | Success; seats fall by 2                                 |
| M-08   | My Bookings, then Cancel the booking                                  | Status cancelled; seats restored                         |
| M-09   | As admin: create, edit, add seats to and delete an event              | Each works; delete is refused for an event with bookings |
| M-10   | Reload on `/bookings` and `/admin`                                    | Page loads (rewrite works), session kept                 |
| M-11   | Check the browser console and network tab                             | No CORS errors; no secrets in responses                  |
| M-12   | Leave the app idle for over 15 minutes, then reload                   | Wake banner appears; app recovers without errors         |

### 12.9 Failure plan

If deployment fails or consumes time past the Section 14 cut line, it is dropped. The README then says "Deployment not included" and nothing else changes. A broken live link is worse than none, so the link goes into the README only after M-01 to M-12 pass, and is re-checked just before submission.

## 13. README, clean-clone verification and submission

The README is what a reviewer reads first, and DL-02 lists exactly what it must hold. This section fixes its outline, the evidence it embeds, the clean-clone test, and the submission mechanics.

### 13.1 README outline

| **\#** | **Section**                                 | **Satisfies**  | **Content**                                                                                                                         |
|--------|---------------------------------------------|----------------|-------------------------------------------------------------------------------------------------------------------------------------|
| 1      | Title, CI badge, live link (if deployed)    | RC-01, OP-01   | One-line description; status badge for `main`                                                                                       |
| 2      | Reviewer quick tour                         | RC-10          | Five links: the RED, GREEN, REFACTOR example in `git log`; the concurrency tests; the test report; `prompts/`; the decision records |
| 3      | What this is                                | DL-02          | A clear explanation: the problem, the users (user and admin), the main features                                                     |
| 4      | Screenshots                                 | DL-02          | The eight shots of 13.2                                                                                                             |
| 5      | Tech stack and architecture                 | RC-04          | The stack table and the diagram from Section 4.1                                                                                    |
| 6      | Run it locally                              | DL-02          | Prerequisites; the five-command path (13.3); backend and frontend each; demo accounts; environment variables                        |
| 7      | API summary                                 | BE-01          | The 11 endpoints, roles and status codes in one table                                                                               |
| 8      | How the business rules and seat safety work | BR-01 to BR-07 | The conditional update, the invariant, the tests that prove them                                                                    |
| 9      | Tests and test report                       | TS-03, TS-04   | How to run each suite; the generated summary and coverage; a note that RED commits fail CI on purpose                               |
| 10     | My AI Usage                                 | AI-02          | Exactly as 11.5                                                                                                                     |
| 11     | Deliberately out of scope                   | Section 2.12   | Pagination, dark mode, refresh tokens and the rest, stated as judgement                                                             |
| 12     | Deployment note                             | OP-01          | Platforms, cold start behaviour, smoke-test date                                                                                    |

### 13.2 Screenshots

Taken from the seeded database at three widths where noted, saved in `docs/screenshots/`, and embedded with alt text.

| **\#** | **Shot**                                           | **Width**    |
|--------|----------------------------------------------------|--------------|
| 1      | Login and register                                 | 1280         |
| 2      | Dashboard with filters applied                     | 1280 and 375 |
| 3      | Event cards showing a sold-out and a started event | 1280         |
| 4      | Book dialog with the stepper and live total        | 768          |
| 5      | My Bookings with confirmed and cancelled rows      | 1280 and 375 |
| 6      | Cancel confirmation                                | 768          |
| 7      | Admin console and the event form                   | 1280         |
| 8      | Test report and coverage summary                   | n/a          |

### 13.3 Local setup the README must make true

The target is five commands from a fresh clone, each with an expected result in the README:

1.  Copy the example environment files for backend and frontend.
2.  Start PostgreSQL with Docker Compose.
3.  In `backend`: install, apply migrations, seed, start.
4.  In `frontend`: install, start.
5.  Open the printed local address and sign in with a demo account.

A second path covers a developer without Docker: point `DATABASE_URL` at any PostgreSQL instance, or at a Neon branch.

### 13.4 Test report generation

A script runs both suites, then writes into `docs/test-report/`: the verbose list of every test with its result, the coverage summary per package, the date, the commit hash and the Node version. The README embeds the summary and links to the full files. Nothing is typed by hand. The report is regenerated and committed as the last step before the freeze.

### 13.5 Clean-clone walkthrough

Run in a fresh directory, ideally on a second machine or in a clean container, without any local files from development.

| **Step** | **Action**                                                              | **Expected**                                    |
|----------|-------------------------------------------------------------------------|-------------------------------------------------|
| 1        | Clone the repository (or restore from the bundle)                       | No missing files; `git status` is clean         |
| 2        | Follow the README's local setup exactly, copying commands from the page | Every command works as written                  |
| 3        | Run the backend and frontend test suites                                | All pass; coverage at or above the thresholds   |
| 4        | Open the app; sign in as the demo admin and as a demo user              | Both work                                       |
| 5        | Walk the smoke checks M-03 to M-10 locally                              | All pass                                        |
| 6        | Run the test-inventory script from 8.8                                  | No undefined or unreferenced test IDs           |
| 7        | Time the whole walkthrough                                              | Under 15 minutes, which is the README's promise |

Any README step that needed improvisation is a README bug and is fixed before submission.

### 13.6 Submission route (decision D-21)

The PDF offers two routes. The assessment email names where to submit (Q-15).

|         | **Option 1: public GitHub link**                                                                                          | **Option 2: Git bundle**                                         |
|---------|---------------------------------------------------------------------------------------------------------------------------|------------------------------------------------------------------|
| For     | CI history and badge are visible; the live link and repository sit together; a reviewer can browse commits easily         | Nobody else can see or copy the code                             |
| Against | Other applicants could read the code once it is public                                                                    | No CI run history; reviewer must clone from a file               |
| Plan    | Keep the repository **private** until the final audit passes, then make it public and confirm in a private browser window | Create the bundle from the repository root after the last commit |

Recommendation: Option 1 with a private repository until the audit, switching to Option 2 if the senior engineer prefers privacy. Both are fully supported by the plan, and the clean-clone walkthrough applies to either.

**Bundle commands, exactly as the PDF gives them.** Commit all work first, since anything uncommitted is not included. From the repository root, create the bundle with `git bundle create <your-full-name>.bundle --all`, then run `git bundle verify <your-full-name>.bundle`. It must say the bundle is okay. Then upload the file at the link in the assessment email.

### 13.7 Final submission checklist

| **ID** | **Check**                                                        | **How**                                                  | **Pass**                                        |
|--------|------------------------------------------------------------------|----------------------------------------------------------|-------------------------------------------------|
| SUB-01 | First commit is dated after the assessment was received          | Compare the first commit's date with the email timestamp | Later                                           |
| SUB-02 | Repository is new and not derived from an earlier kata           | Review history root and contents                         | Yes                                             |
| SUB-03 | All work is committed                                            | `git status`                                             | Clean                                           |
| SUB-04 | RED, GREEN, REFACTOR pattern is visible                          | Read `git log --oneline --reverse` for three slices      | Test commit precedes each implementation commit |
| SUB-05 | Both test suites pass; coverage thresholds met                   | CI run on the final commit and the clean-clone run       | Green                                           |
| SUB-06 | Test report generated from a real run and committed              | Date and commit hash inside the report                   | Matches the final commit                        |
| SUB-07 | AI trailers, `prompts/` and the AI log reconcile                 | The 11.7 audit                                           | All pass                                        |
| SUB-08 | README has every deliverable                                     | Tick against 13.1 and DL-02                              | Complete, including "My AI Usage"               |
| SUB-09 | Screenshots show the final application                           | Visual check                                             | Current                                         |
| SUB-10 | No secrets, no local paths outside permitted redactions          | Search the repository                                    | None                                            |
| SUB-11 | Clean-clone walkthrough passed                                   | 13.5                                                     | Pass                                            |
| SUB-12 | Live link works (if included)                                    | M-01 to M-12                                             | Pass                                            |
| SUB-13 | Submission artefact opens                                        | Public link in a private window, or bundle verified      | Works                                           |
| SUB-14 | Submitted through the route in the email, with confirmation kept | Screenshot of the confirmation                           | Saved                                           |
| SUB-15 | 100-concurrent-request last-seat race condition (`CON-09`)       | Run `concurrency.test.ts` (`CON-09`) against PostgreSQL  | 1 × 201, 99 × 409, 0 × 500, I1–I5 hold          |

### 13.8 After submission

Do not push or change anything after submitting, for either route. Keep the exports and the AI log. Use the interview crib sheet of 11.6 to prepare.

## 14. Schedule, milestones and risk register

### 14.1 Time model

The deadline is Sunday 13 December 2026, 22:00 IST. Section 1 budgeted about 35 usable hours from Friday 11 December, 11:15 IST. Revision 2 and the senior-engineer review have used part of Friday, so **Friday's windows shift by however much time has passed; Saturday and Sunday gates do not move**. The plan is built backwards from fixed gates, and it carries almost no slack inside the mandatory work, so the cut line in 14.3 matters.

### 14.2 Phases and gates

| **Phase** | **Work**                                                                                                                                                                                      | **Budget** | **Needs approval first**                                                                        |
|-----------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|------------|-------------------------------------------------------------------------------------------------|
| P0        | Repository, tooling, CI skeleton, Docker Compose, `.gitmessage`; Prisma 7 and Neon spike in a scratch directory (migrate, interactive transaction, conditional update); export AI session S-0 | 1.5 h      | D-19, D-20, D-23 and D-26 before the first commit; D-03 and D-25 are tested by the spike itself |
| P1        | Backend S0 to S3: skeleton, schema and constraints, auth, middleware (DBC-01 to 07, AUTH, AUTHZ)                                                                                              | 5 h        | D-01, D-03, D-08, D-09, D-10, D-13, D-18                                                        |
| P2        | Backend S4 to S6: create, list, update, delete, add-seats, search (EVT, SRCH)                                                                                                                 | 5 h        | D-05, D-06, D-11, D-12, D-13, D-14, D-16, D-17                                                  |
| P3        | Backend S7 to S10: book, cancel, my bookings, concurrency (BK, CAN, MB, CON)                                                                                                                  | 6 h        | D-02, D-04, D-15                                                                                |
| P4        | Frontend: scaffold, auth, dashboard, search, booking, My Bookings, admin (UI-01 to UI-21)                                                                                                     | 9 h        | D-17, D-24                                                                                      |
| P5        | README, screenshots, test report, mutation spot check, decision records, AI log, interview sheet                                                                                              | 3 h        | None                                                                                            |
| P6        | Deployment and production smoke checks (optional)                                                                                                                                             | 2.5 h      | D-22                                                                                            |
| P7        | Final audit, clean clone, submit                                                                                                                                                              | 2 h        | D-21                                                                                            |

Total about 34 hours.

| **Gate** | **When**                                     | **Condition**                                                                                                                                                                     |
|----------|----------------------------------------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| G0       | Before the first commit, and again before P1 | Senior engineer has approved D-19, D-20, D-23 and D-26 (first commit), then D-01, D-03, D-08, D-09, D-10, D-13 and D-18 (P1), or has approved the recommended defaults in writing |
| G1       | Saturday 23:00 IST                           | Backend slices S0 to S10 green; invariant checker passing                                                                                                                         |
| G2       | Sunday 11:00 IST                             | Frontend features complete and all UI tests written                                                                                                                               |
| G3       | **Sunday 12:00 IST**                         | **Feature freeze.** After this, only fixes, docs and deployment                                                                                                                   |
| G4       | Sunday 15:00 IST                             | README, screenshots and test report done; pre-submission audit passing                                                                                                            |
| G5       | Sunday 17:00 IST                             | Deployment finished or dropped                                                                                                                                                    |
| G6       | **Sunday 18:00 IST**                         | **Submission target.** Four hours of buffer remain before 22:00                                                                                                                   |

Suggested windows: Friday remainder, P0 and the start of P1; Saturday 09:00 to 13:00 P2, 14:00 to 19:00 P3, 20:00 to 23:00 start of P4; Sunday 07:00 to 12:00 finish P4, 12:00 to 15:00 P5, 15:00 to 17:00 P6, 17:00 to 18:00 P7.

### 14.3 Cut line

If a gate is missed, drop items in this order. Mandatory work and Tier 0 compliance are never cut.

| **Order** | **Cut**                                                               | **Effect**                                             |
|-----------|-----------------------------------------------------------------------|--------------------------------------------------------|
| 1         | Deployment (P6, OP-01)                                                | README says "Deployment not included"                  |
| 2         | Rate limiting (RC-11) and request-ID logging (RC-07)                  | Hygiene extras                                         |
| 3         | Decision records reduced from five to two (RC-04)                     | Less decision evidence                                 |
| 4         | UI polish: skeletons, motion, filter-bar disclosure                   | Functional but plainer                                 |
| 5         | CON-05 to CON-07 (keep CON-01 to CON-04, CON-06 and CON-08)           | Less concurrency evidence, core guarantee still proven |
| 6         | Frontend coverage threshold lowered from 70% to a stated lower figure | Disclosed in the README                                |

### 14.4 Risk register

| **ID** | **Risk**                                                                                              | **Likelihood** | **Impact** | **Mitigation**                                                                                                 | **Trigger and fallback**                                                                                                              |
|--------|-------------------------------------------------------------------------------------------------------|----------------|------------|----------------------------------------------------------------------------------------------------------------|---------------------------------------------------------------------------------------------------------------------------------------|
| R-01   | Senior-engineer approval arrives late                                                                 | Medium         | High       | Work that needs no decision (P0, S0, S1) proceeds while waiting; Section 15 gives a default for every decision | No answer by G0: proceed on the defaults and record that                                                                              |
| R-02   | Prisma 7, its adapter or Neon behaves unexpectedly (transactions, conditional update, P2025 handling) | Medium         | High       | The P0 spike proves each before slices depend on them                                                          | Spike fails: fall back to the other adapter, then to Prisma 6 with its documentation, then to `SELECT ... FOR UPDATE` (7.2, option B) |
| R-03   | Overall schedule overrun                                                                              | High           | High       | Gates and the 14.3 cut line                                                                                    | Apply cuts in order at the first missed gate                                                                                          |
| R-04   | A commit misses its AI trailer, or a session is missing from `prompts/`                               | Medium         | Very high  | Template, audit (11.7), export at the end of each block                                                        | Fix the log and add the missing export; never rewrite pushed history                                                                  |
| R-05   | Render or Neon cold starts frustrate a reviewer                                                       | High           | Medium     | Wake banner, README note, optional keep-alive (D-22)                                                           | Document it; the local path is primary                                                                                                |
| R-06   | RED commits show red CI marks and look like sloppiness                                                | Medium         | Medium     | README sentence and "reviewer quick tour" explain                                                              | Link the explanation from the badge                                                                                                   |
| R-07   | Concurrency tests are flaky                                                                           | Medium         | High       | Serial files, pool sized for the parallelism, short transactions, seeded randomness                            | Fix the cause; never retry-until-green or loosen an assertion                                                                         |
| R-08   | Docker is unavailable on the laptop                                                                   | Low            | Medium     | Use a dedicated Neon branch for the test database (8.2)                                                        | Switch at P0 if `docker compose` fails                                                                                                |
| R-09   | Frontend scope creep                                                                                  | High           | Medium     | Stretch list is closed (2.12); G3 freeze                                                                       | Cut line 4                                                                                                                            |
| R-10   | The AI account hits its usage limit again                                                             | High           | High       | Export before long sessions; this document is the handover; plan for more than one tool or account             | Continue in a new session from this document and export both                                                                          |
| R-11   | First-commit date is earlier than the assessment's receipt                                            | Low            | Very high  | Confirm the email timestamp before the first commit (10.8)                                                     | If doubtful, start a fresh repository                                                                                                 |
| R-12   | A secret or personal data lands in the repository or `prompts/`                                       | Low            | High       | `.env` ignored; redact only as 11.3 allows; search at SUB-10                                                   | Rotate the secret; record the redaction                                                                                               |
| R-13   | Laptop failure loses work                                                                             | Low            | Very high  | Push at the end of every block to a private remote                                                             | Clone and continue                                                                                                                    |
| R-14   | Code resembles other public code                                                                      | Low            | Very high  | Write and understand each piece; the self-audit before submission (GT-03)                                      | Rewrite anything you cannot explain                                                                                                   |
| R-15   | Test-ID cross-reference drifts as the matrix changes                                                  | Medium         | Low        | The 8.8 script                                                                                                 | Run it in CI                                                                                                                          |

## 15. Decisions, senior-engineer review and change control

This section is what the senior software engineer is asked to approve. Every decision has a recommended default so that work can start if an answer is late (risk R-01). Decisions marked **Approve** change behaviour, data or compliance and should be explicitly confirmed. Those marked **Inform** are engineering choices the reviewer may simply note.

### 15.1 Decision register

| **ID** | **Decision**                                                                                                        | **Recommended**                                                                                                                                                                                                                                                                                                   | **Alternative**                                                                                                                                                                                                                              | **Needed for** | **Level** |
|--------|---------------------------------------------------------------------------------------------------------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|----------------|-----------|
| D-01   | How admins come to exist (Q-01)                                                                                     | Seed script from environment variables; register always creates a user and rejects `role`                                                                                                                                                                                                                         | An admin-creation endpoint, or a role field at registration                                                                                                                                                                                  | P1             | Approve   |
| D-02   | How seats are reserved without overselling                                                                          | One atomic conditional `UPDATE` inside a transaction (7.2, A), with `pg.Pool` (`max: 25`, `connectionTimeoutMillis: 15000`) and Prisma `maxWait: 15000` so 100+ concurrent buyers serialize without timeouts | `SELECT ... FOR UPDATE` (B) as a fallback; optimistic version or serialisable isolation rejected | P3             | Approve   |
| D-03   | Prisma version and connection method                                                                                | Prisma 7, with the client and CLI both pinned to major 7, and the `pg` driver adapter for every environment; migrations on Neon's direct URL, the app on the pooled URL. Prisma's release status page says `latest` points at an 8 release candidate and 6 stopped receiving security patches on 19 November 2026 | Neon's serverless-driver adapter; Prisma 6 (unsupported)                                                                                                                                                                                     | P0             | Approve   |
| D-04   | Booking stores unit price and total at booking time                                                                 | Yes, with a `CHECK` tying them together                                                                                                                                                                                                                                                                           | Store only the total                                                                                                                                                                                                                         | P3             | Approve   |
| D-05   | Seat counts change only via book, cancel and add-seats; `totalSeats` column; `PUT` with seat fields gets 400 (Q-05) | Yes                                                                                                                                                                                                                                                                                                               | Let `PUT` set seats                                                                                                                                                                                                                          | P2             | Approve   |
| D-06   | Deleting an event that has any booking (Q-06)                                                                       | 409 and a `RESTRICT` foreign key                                                                                                                                                                                                                                                                                  | Cascade delete; soft delete                                                                                                                                                                                                                  | P2             | Approve   |
| D-07   | Test strategy                                                                                                       | Unit tests with fakes; integration and concurrency tests on real PostgreSQL                                                                                                                                                                                                                                       | An in-memory database for integration (the PDF forbids it for the app)                                                                                                                                                                       | P1             | Inform    |
| D-08   | Token transport and storage                                                                                         | JWT, HS256, 24 hours, `Authorization` header, kept in `localStorage`; no refresh tokens                                                                                                                                                                                                                           | An HTTP-only cookie (needs CSRF handling and a cookie-aware CORS setup)                                                                                                                                                                      | P1, P4         | Approve   |
| D-09   | Role handling after login                                                                                           | Role is in the token, with no per-request user lookup; a demoted admin keeps access until expiry (4.5). AUTHZ-05 is then not implemented                                                                                                                                                                          | Look the user up on every request, which adds one query per call and activates AUTHZ-05                                                                                                                                                      | P1             | Approve   |
| D-10   | What "Protected" means (Q-02)                                                                                       | Every route except register, login and health needs a token                                                                                                                                                                                                                                                       | Public event list                                                                                                                                                                                                                            | P1             | Approve   |
| D-11   | "Upcoming" semantics (Q-03)                                                                                         | List and no-date search return upcoming events; date filters return all matches                                                                                                                                                                                                                                   | Always upcoming only                                                                                                                                                                                                                         | P2             | Approve   |
| D-12   | Category list (Q-07)                                                                                                | Closed enum of the four examples                                                                                                                                                                                                                                                                                  | Free text, normalised                                                                                                                                                                                                                        | P2             | Approve   |
| D-13   | Event code format and database defence (Q-09)                                                                       | Trimmed, uppercase, 3 to 20 characters of letters, digits and hyphens; a `CHECK` that stored codes and emails are normalised (new in revision 2)                                                                                                                                                                  | Service-level normalisation only                                                                                                                                                                                                             | P1, P2         | Approve   |
| D-14   | Money, currency and early data (Q-08, Q-10)                                                                         | `numeric(10,2)`, zero allowed, shown in INR; past-dated events may be created                                                                                                                                                                                                                                     | Currency column; reject past dates on create                                                                                                                                                                                                 | P2             | Approve   |
| D-15   | Status codes and precedence (Q-12)                                                                                  | 400, 401, 403, 404, 409 as in 4.6, with the precedence of 6.10 and 6.13                                                                                                                                                                                                                                           | 422 for rule violations                                                                                                                                                                                                                      | P3             | Approve   |
| D-16   | No single-event endpoint; `PUT` is a full replace (Q-04, Q-05)                                                      | Yes                                                                                                                                                                                                                                                                                                               | Add `GET /api/events/:id`; allow partial updates                                                                                                                                                                                             | P2             | Approve   |
| D-17   | Admins see started events through search (Q-19)                                                                     | The admin switch calls search with a very early `dateFrom`                                                                                                                                                                                                                                                        | A dedicated admin list endpoint                                                                                                                                                                                                              | P2, P4         | Approve   |
| D-18   | Password rule                                                                                                       | At least 8 characters; at most 72 bytes (bcrypt's limit counted in bytes)                                                                                                                                                                                                                                         | A lower byte limit with pre-hashing                                                                                                                                                                                                          | P1             | Approve   |
| D-19   | Co-author trailer identity                                                                                          | `Co-authored-by: Claude <noreply@anthropic.com>`, plus each other tool's own name                                                                                                                                                                                                                                 | The PDF's example address `AI@users.noreply.github.com` used literally. Reason for the recommendation: that address resembles a GitHub account name and might attribute commits to an unrelated user; this should be checked before choosing | P0             | Approve   |
| D-20   | Commit policy                                                                                                       | `main` only, no squashing or rewriting; trailer on by default; RED commits fail CI on purpose; no pre-commit test hook                                                                                                                                                                                            | Feature branches with merge commits                                                                                                                                                                                                          | P0             | Approve   |
| D-21   | Submission route                                                                                                    | Public GitHub link, repository private until the final audit                                                                                                                                                                                                                                                      | Git bundle                                                                                                                                                                                                                                   | P7             | Approve   |
| D-22   | Deployment details                                                                                                  | No keep-alive pings (Option A); migrations applied in the Render build with the direct URL; deploy after CI passes if offered                                                                                                                                                                                     | Keep-alive during the review window; migrations run by hand                                                                                                                                                                                  | P6             | Approve   |
| D-23   | Supporting libraries beyond the selected stack                                                                      | Vite, React Router, TanStack Query, Radix Dialog, Zod, `jsonwebtoken`, `bcryptjs`, Helmet, `cors`, `pino`, MSW, `user-event`, ESLint, Prettier (reasons in 3 and 9.1)                                                                                                                                             | Fewer libraries with more hand-written code                                                                                                                                                                                                  | P0             | Approve   |
| D-24   | Frontend design choices                                                                                             | Tailwind 4, hand-written validators, light theme only, no component library beyond Radix Dialog                                                                                                                                                                                                                   | Tailwind 3.4; a component kit                                                                                                                                                                                                                | P4             | Inform    |
| D-25   | Node version                                                                                                        | Node 22 LTS, at least 22.18, pinned in `.nvmrc`, `engines` and Render                                                                                                                                                                                                                                             | Node 24 LTS                                                                                                                                                                                                                                  | P0             | Inform    |
| D-26   | Commit the planning document and planning-session exports                                                           | Yes, in the first commit, with the AI trailer                                                                                                                                                                                                                                                                     | Keep them out of the repository (the sessions still go in `prompts/`)                                                                                                                                                                        | P0             | Approve   |
| D-27   | Coverage thresholds                                                                                                 | Backend 85% overall and 90% for services and domain helpers; frontend 70%                                                                                                                                                                                                                                         | Lower or higher                                                                                                                                                                                                                              | P0             | Inform    |
| D-28   | Extra health endpoints                                                                                              | `GET /api/health` and `GET /api/health/ready`, public                                                                                                                                                                                                                                                             | None                                                                                                                                                                                                                                         | P1             | Inform    |

Needed before the **first commit**: D-19, D-20, D-23, D-26. Needed before **P1** begins (gate G0): D-01, D-03, D-08, D-09, D-10, D-13, D-18. Everything else is approved in time for the phase named in "Needed for".

### 15.2 Questions to put to the senior engineer

1.  Is a closed category list acceptable when the PDF says "for example" (D-12)?
2.  Is role-in-token acceptable, or should the server look the user up on each request (D-09)?
3.  Should an event with bookings be undeletable (D-06), or would the assessor expect cascading or soft deletion?
4.  Is `localStorage` acceptable for the token at this scope (D-08)?
5.  Which co-author address should the trailer use (D-19)?
6.  Is it acceptable to commit this planning document and the planning-session exports in the first commit (D-26)?
7.  Public link or bundle (D-21)?
8.  Is Prisma 7 with the `pg` adapter the right call given Prisma's current release status (D-03)?

### 15.3 Code review checklist

Used by you before each commit batch and by the senior engineer on review (CC-01, CC-02).

| **Area**            | **Check**                                                                                                                                                                                                                                      |
|---------------------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Layering            | Controllers contain no business rules and never import Prisma; services never import Express; only repositories touch Prisma                                                                                                                   |
| SOLID               | Each file has one reason to change; new rules are added as schemas or policy functions, not by editing controllers; services depend on interfaces and receive `Clock` and `TransactionRunner`; one composition root wires real implementations |
| Naming and comments | Names say what, not how; comments explain why, a rule or a PDF reference, not what the line already says; public functions have a short doc comment                                                                                            |
| Errors              | Typed errors only; one central handler; no stack traces or SQL in responses                                                                                                                                                                    |
| Validation          | Zod at the edge; rules that depend on data in services; constraints in the database; bound parameters only                                                                                                                                     |
| Security            | No secrets in code; Helmet and strict CORS; bcrypt for passwords; token verified on every protected route; ownership checked in the service                                                                                                    |
| Concurrency         | No read-modify-write with absolute values; seat changes are single conditional updates; transactions are short                                                                                                                                 |
| Tests               | One behaviour per test; the failing message was seen; no logic in tests; no test depends on another's data; names read as specifications                                                                                                       |
| Frontend            | No business rule duplicated beyond cheap checks; mutations never auto-retried; every list has loading, empty and error states; keyboard and labels work                                                                                        |
| Hygiene             | Lint, formatting and type-check clean; no dead code or commented-out code; no `any` without a comment                                                                                                                                          |

### 15.4 Change control after approval

- A decision in 15.1 changes only by a new commit to this document under `docs/planning/`, with a one-line reason in its message and an AI trailer if AI helped.
- A change that alters the API, the schema, a business rule or the AI-compliance process goes back to the senior engineer before coding. A purely internal change (file layout, naming, library swap behind an interface) is recorded and noted in the next commit.
- Five decision records in `docs/decisions/` (D-02, D-04, D-05, D-08 and D-09) are written as those decisions are implemented.

### 15.5 Changes from revision 1 to revision 2

| **Section**   | **Change**                                                                                                                                 | **Reason**                                                                      |
|---------------|--------------------------------------------------------------------------------------------------------------------------------------------|---------------------------------------------------------------------------------|
| Title block   | Revision note added                                                                                                                        | Traceability                                                                    |
| 1             | "5 business rules" reworded; rejection-risk sentence uses the PDF's exact phrasing; time-budget sentence rebased; decision pointer updated | 2.14                                                                            |
| 2             | Count wording; AU-02 and Q-02 wording; Q-04, Q-07, Q-16 rows revised; Q-19 to Q-21 added; 2.14 verification log added                      | PDF verification                                                                |
| 3             | Pitfall 1 replaced (Prisma 7 pinned); pitfalls 7 and 8 added; Node version added                                                           | Prisma's current release status                                                 |
| 5.2           | `CHECK` constraints for normalised `code` and `email`; test range DBC-01 to DBC-07                                                         | The database should defend uniqueness after normalisation, not just the service |
| 6.3, AUTH-06  | Password maximum counted in bytes                                                                                                          | bcrypt's limit is in bytes                                                      |
| 7.3           | Implementation note on the reservation's no-match case                                                                                     | Prisma behaviour                                                                |
| 8.4, 8.7, 8.8 | UI mapping; DBC, CON and UI rows; inventory                                                                                                | Completion                                                                      |
| AUTHZ-05      | Tied to decision D-09                                                                                                                      | Dangling reference                                                              |
| 9 to 15       | New                                                                                                                                        | Completion                                                                      |

Nothing in the architecture of Sections 4 to 7 was reversed.

### 15.6 Review sign-off

| **Reviewer** | **Date** | **Decision (approved, approved with changes, rejected)** | **Notes** |
|--------------|----------|----------------------------------------------------------|-----------|
|              |          |                                                          |           |
