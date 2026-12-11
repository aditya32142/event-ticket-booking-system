# Test Report

- **Generated**: 2026-12-11T16:00:42.238Z
- **Commit**: 7ee5c60
- **Node**: v24.18.0

## Backend Test Results & Coverage

```text
RUN  v5.1.2 C:/Users/54642/Downloads/event-ticket-booking-system/backend
      Coverage enabled with v8

 ✓ tests/integration/concurrency.test.ts > Concurrency and Data-Consistency Invariants (CON-01 to CON-09) > CON-01: two buyers competing for the last seat produce one 201 and one 409 SOLD_OUT 446ms
 ✓ tests/integration/concurrency.test.ts > Concurrency and Data-Consistency Invariants (CON-01 to CON-09) > CON-02: demand exceeds supply (20x1 and 5x4) never oversells or returns 500 479ms
 ✓ tests/integration/concurrency.test.ts > Concurrency and Data-Consistency Invariants (CON-01 to CON-09) > CON-03: simultaneous double cancel returns one 200 and one 409 ALREADY_CANCELLED 133ms
 ✓ tests/integration/concurrency.test.ts > Concurrency and Data-Consistency Invariants (CON-01 to CON-09) > CON-04: add-seats concurrent with 10 single bookings leaves exact capacity and available seats 221ms
 ✓ tests/integration/concurrency.test.ts > Concurrency and Data-Consistency Invariants (CON-01 to CON-09) > CON-05: interleaved parallel books and cancels across 5 users x 10 rounds preserve invariants 1208ms
 ✓ tests/integration/concurrency.test.ts > Concurrency and Data-Consistency Invariants (CON-01 to CON-09) > CON-06: seeded random sequence of 200 parallel operations preserves I1 to I5 after every batch 2333ms
 ✓ tests/integration/concurrency.test.ts > Concurrency and Data-Consistency Invariants (CON-01 to CON-09) > CON-07: concurrent price update during 10 bookings records exact old or new price per booking 194ms
 ✓ tests/integration/concurrency.test.ts > Concurrency and Data-Consistency Invariants (CON-01 to CON-09) > CON-08: concurrent registrations with same email in different case yield one 201 and one 409 525ms
 ✓ tests/integration/concurrency.test.ts > Concurrency and Data-Consistency Invariants (CON-01 to CON-09) > CON-09: 100 concurrent buyers racing for 1 remaining seat -> 1 x 201, 99 x 409, 0 x 500, no overselling 2136ms
 ✓ tests/integration/bookingsCancel.test.ts > Cancel Booking API (CAN-01 to CAN-05, CAN-07 to CAN-12) > CAN-01 & CAN-11: owner cancels multi-ticket booking before event and restores exact seats 596ms
 ✓ tests/integration/bookingsCancel.test.ts > Cancel Booking API (CAN-01 to CAN-05, CAN-07 to CAN-12) > CAN-02: cancelling an already-cancelled booking fails with 409 ALREADY_CANCELLED without raising seats again 311ms
 ✓ tests/integration/bookingsCancel.test.ts > Cancel Booking API (CAN-01 to CAN-05, CAN-07 to CAN-12) > CAN-03 & CAN-04: another user or admin cannot cancel someone else booking (403 FORBIDDEN) 466ms
 ✓ tests/integration/bookingsCancel.test.ts > Cancel Booking API (CAN-01 to CAN-05, CAN-07 to CAN-12) > CAN-05: cannot cancel a booking after the event has started (409 EVENT_STARTED) 226ms
 ✓ tests/integration/bookingsCancel.test.ts > Cancel Booking API (CAN-01 to CAN-05, CAN-07 to CAN-12) > CAN-07 & CAN-08: handles unknown/malformed booking IDs and unauthenticated calls 221ms
 ✓ tests/integration/bookingsCancel.test.ts > Cancel Booking API (CAN-01 to CAN-05, CAN-07 to CAN-12) > CAN-09: freed seats from cancellation can be booked by another user 667ms
 ✓ tests/integration/bookingsCancel.test.ts > Cancel Booking API (CAN-01 to CAN-05, CAN-07 to CAN-12) > CAN-10: failure while returning seats rolls back booking cancellation in PostgreSQL 465ms
 ✓ tests/integration/bookingsCancel.test.ts > Cancel Booking API (CAN-01 to CAN-05, CAN-07 to CAN-12) > CAN-12: enforces precedence 404 -> 403 -> 409 ALREADY_CANCELLED -> 409 EVENT_STARTED 790ms
 ✓ tests/integration/bookingsBook.test.ts > Book Tickets API (BK-01, BK-02, BK-04 to BK-10, BK-13 to BK-17) > BK-01 & BK-04 & BK-05: books tickets, snapshots price, and decrements seats to 0 514ms
 ✓ tests/integration/bookingsBook.test.ts > Book Tickets API (BK-01, BK-02, BK-04 to BK-10, BK-13 to BK-17) > BK-02: price snapshot survives subsequent admin price update 760ms
 ✓ tests/integration/bookingsBook.test.ts > Book Tickets API (BK-01, BK-02, BK-04 to BK-10, BK-13 to BK-17) > BK-06 & BK-07: rejects insufficient seats and sold-out events with 409 without changing seats 382ms
 ✓ tests/integration/bookingsBook.test.ts > Book Tickets API (BK-01, BK-02, BK-04 to BK-10, BK-13 to BK-17) > BK-08 & BK-09: rejects invalid ticket counts and malformed bodies with 400 378ms
 ✓ tests/integration/bookingsBook.test.ts > Book Tickets API (BK-01, BK-02, BK-04 to BK-10, BK-13 to BK-17) > BK-10: rejects booking for an event that has already started with 409 EVENT_STARTED 525ms
 ✓ tests/integration/bookingsBook.test.ts > Book Tickets API (BK-01, BK-02, BK-04 to BK-10, BK-13 to BK-17) > BK-13 & BK-14: handles unknown/malformed event IDs and unauthenticated calls 527ms
 ✓ tests/integration/bookingsBook.test.ts > Book Tickets API (BK-01, BK-02, BK-04 to BK-10, BK-13 to BK-17) > BK-15 & BK-16: allows same user to book twice and allows admin to book 555ms
 ✓ tests/integration/bookingsBook.test.ts > Book Tickets API (BK-01, BK-02, BK-04 to BK-10, BK-13 to BK-17) > BK-17: rolls back seat reservation in PostgreSQL when booking insert fails 419ms
 ✓ tests/integration/auth.test.ts > Authentication API (AUTH-01 to AUTH-03, AUTH-07 to AUTH-13) > AUTH-01: registers a user with valid data and excludes password/hash 339ms
 ✓ tests/integration/auth.test.ts > Authentication API (AUTH-01 to AUTH-03, AUTH-07 to AUTH-13) > AUTH-02: stores bcrypt-hashed password in database 286ms
 ✓ tests/integration/auth.test.ts > Authentication API (AUTH-01 to AUTH-03, AUTH-07 to AUTH-13) > AUTH-03: rejects duplicate email in different case with 409 EMAIL_TAKEN 338ms
 ✓ tests/integration/auth.test.ts > Authentication API (AUTH-01 to AUTH-03, AUTH-07 to AUTH-13) > AUTH-07: rejects registration when body includes role field 79ms
 ✓ tests/integration/auth.test.ts > Authentication API (AUTH-01 to AUTH-03, AUTH-07 to AUTH-13) > AUTH-08: rejects registration with missing name, email, or password 77ms
 ✓ tests/integration/auth.test.ts > Authentication API (AUTH-01 to AUTH-03, AUTH-07 to AUTH-13) > AUTH-09: normalizes email on register and allows login with normalized address 353ms
 ✓ tests/integration/auth.test.ts > Authentication API (AUTH-01 to AUTH-03, AUTH-07 to AUTH-13) > AUTH-10: login returns verified JWT with user id, role, and 24h expiry 302ms
 ✓ tests/integration/auth.test.ts > Authentication API (AUTH-01 to AUTH-03, AUTH-07 to AUTH-13) > AUTH-11 & AUTH-12: wrong password and unknown email return identical 401 INVALID_CREDENTIALS 334ms
 ✓ tests/integration/auth.test.ts > Authentication API (AUTH-01 to AUTH-03, AUTH-07 to AUTH-13) > AUTH-13: login with missing fields returns 400 VALIDATION_ERROR 59ms
 ✓ tests/integration/bookingsMe.test.ts > My Bookings API (MB-01 to MB-08) > MB-01, MB-02, MB-03 & MB-06: returns only caller bookings newest first, including cancelled and event summary 809ms
 ✓ tests/integration/bookingsMe.test.ts > My Bookings API (MB-01 to MB-08) > MB-04 & MB-05: returns empty array for user with no bookings and 401 when unauthenticated 230ms
 ✓ tests/integration/bookingsMe.test.ts > My Bookings API (MB-01 to MB-08) > MB-07 & MB-08: sets canCancel true only for confirmed bookings on future events 272ms
 ✓ tests/integration/eventsCreateList.test.ts > Events Create & List API (EVT-01 to EVT-05, EVT-11 to EVT-13) > EVT-01: admin creates a valid event with uppercased code and matching totalSeats 253ms
 ✓ tests/integration/eventsCreateList.test.ts > Events Create & List API (EVT-01 to EVT-05, EVT-11 to EVT-13) > EVT-02 & EVT-03: rejects duplicate event code regardless of case or spaces with 409 EVENT_CODE_TAKEN 132ms
 ✓ tests/integration/eventsCreateList.test.ts > Events Create & List API (EVT-01 to EVT-05, EVT-11 to EVT-13) > EVT-04: concurrent creates with same code produce one 201 and one 409 72ms
 ✓ tests/integration/eventsCreateList.test.ts > Events Create & List API (EVT-01 to EVT-05, EVT-11 to EVT-13) > EVT-05: rejects requests missing each required field with 400 naming the field 79ms
 ✓ tests/integration/eventsCreateList.test.ts > Events Create & List API (EVT-01 to EVT-05, EVT-11 to EVT-13) > EVT-11 & EVT-12: lists upcoming events soonest first, includes sold-out, excludes past 110ms
 ✓ tests/integration/eventsCreateList.test.ts > Events Create & List API (EVT-01 to EVT-05, EVT-11 to EVT-13) > EVT-13: returns 200 with empty array when no upcoming events exist 87ms
 ✓ tests/integration/eventsCreateList.test.ts > Events Create & List API (EVT-01 to EVT-05, EVT-11 to EVT-13) > EVT-PAST: rejects creating an event with dateTime in the past (400 VALIDATION_ERROR) 67ms
 ✓ tests/integration/eventsManage.test.ts > Events Update, Delete & Add Seats API (EVT-15 to EVT-27, AUTHZ-08) > EVT-15 & AUTHZ-08: admin updates event details without changing seats and updates updatedAt 322ms
 ✓ tests/integration/eventsManage.test.ts > Events Update, Delete & Add Seats API (EVT-15 to EVT-27, AUTHZ-08) > EVT-16: update unknown UUID returns 404 EVENT_NOT_FOUND and malformed ID returns 400 85ms
 ✓ tests/integration/eventsManage.test.ts > Events Update, Delete & Add Seats API (EVT-15 to EVT-27, AUTHZ-08) > EVT-17: updating to another event code fails with 409 EVENT_CODE_TAKEN 94ms
 ✓ tests/integration/eventsManage.test.ts > Events Update, Delete & Add Seats API (EVT-15 to EVT-27, AUTHZ-08) > EVT-18: rejects seatsAvailable or totalSeats in PUT body with 400 pointing to add-seats 101ms
 ✓ tests/integration/eventsManage.test.ts > Events Update, Delete & Add Seats API (EVT-15 to EVT-27, AUTHZ-08) > EVT-19: price change leaves existing booking snapshot unchanged 73ms
 ✓ tests/integration/eventsManage.test.ts > Events Update, Delete & Add Seats API (EVT-15 to EVT-27, AUTHZ-08) > EVT-20: admin deletes an event with no bookings (204) 86ms
 ✓ tests/integration/eventsManage.test.ts > Events Update, Delete & Add Seats API (EVT-15 to EVT-27, AUTHZ-08) > EVT-21: deleting an event with bookings (even cancelled) fails with 409 EVENT_HAS_BOOKINGS 82ms
 ✓ tests/integration/eventsManage.test.ts > Events Update, Delete & Add Seats API (EVT-15 to EVT-27, AUTHZ-08) > EVT-22: deleting an unknown event returns 404 EVENT_NOT_FOUND 70ms
 ✓ tests/integration/eventsManage.test.ts > Events Update, Delete & Add Seats API (EVT-15 to EVT-27, AUTHZ-08) > EVT-23 & EVT-27: add-seats atomically increases seatsAvailable and totalSeats, reviving sold-out event 88ms
 ✓ tests/integration/eventsManage.test.ts > Events Update, Delete & Add Seats API (EVT-15 to EVT-27, AUTHZ-08) > EVT-24: rejects invalid add-seats values with 400 and leaves seats unchanged 68ms
 ✓ tests/integration/eventsManage.test.ts > Events Update, Delete & Add Seats API (EVT-15 to EVT-27, AUTHZ-08) > EVT-26: add-seats on unknown event returns 404 EVENT_NOT_FOUND 66ms
 ✓ tests/integration/eventsSearch.test.ts > Events Search API (SRCH-01 to SRCH-15) > SRCH-01 to SRCH-03 & SRCH-08: filters by name, venue, category, and AND combination 273ms
 ✓ tests/integration/eventsSearch.test.ts > Events Search API (SRCH-01 to SRCH-15) > SRCH-04 & SRCH-05: inclusive and one-sided date range filters 81ms
 ✓ tests/integration/eventsSearch.test.ts > Events Search API (SRCH-01 to SRCH-15) > SRCH-06 & SRCH-07: inclusive and one-sided price range filters 104ms
 ✓ tests/integration/eventsSearch.test.ts > Events Search API (SRCH-01 to SRCH-15) > SRCH-09, SRCH-10 & SRCH-12: no filters excludes past; past date range returns past; no match returns empty 67ms
 ✓ tests/integration/eventsSearch.test.ts > Events Search API (SRCH-01 to SRCH-15) > SRCH-11: rejects invalid search query parameters with 400 VALIDATION_ERROR 75ms
 ✓ tests/integration/eventsSearch.test.ts > Events Search API (SRCH-01 to SRCH-15) > SRCH-13 & SRCH-14: treats % literally and handles SQL injection-shaped input safely 79ms
 ✓ tests/integration/eventsSearch.test.ts > Events Search API (SRCH-01 to SRCH-15) > SRCH-15: PUT /api/events/search validates UUID param (400) and unauthenticated search returns 401 49ms
 ✓ tests/integration/dbConstraints.test.ts > Database constraints and migrations (DBC-01 to DBC-07) > DBC-05: runs on real PostgreSQL with expected tables, enums, and indexes 87ms
 ✓ tests/integration/dbConstraints.test.ts > Database constraints and migrations (DBC-01 to DBC-07) > DBC-01: enforces event CHECK constraints on seats and price 113ms
 ✓ tests/integration/dbConstraints.test.ts > Database constraints and migrations (DBC-01 to DBC-07) > DBC-02: enforces booking CHECK constraints on tickets, totalPrice, and cancelledAt 93ms
 ✓ tests/integration/dbConstraints.test.ts > Database constraints and migrations (DBC-01 to DBC-07) > DBC-03: enforces unique and normalized uppercase event code 113ms
 ✓ tests/integration/dbConstraints.test.ts > Database constraints and migrations (DBC-01 to DBC-07) > DBC-04: foreign keys restrict deletion of users/events with bookings and reject orphans 105ms
 ✓ tests/integration/dbConstraints.test.ts > Database constraints and migrations (DBC-01 to DBC-07) > DBC-06: rejects invalid enums and unnormalized/duplicate emails at DB level 141ms
 ✓ tests/integration/dbConstraints.test.ts > Database constraints and migrations (DBC-01 to DBC-07) > DBC-07: preserves exact decimals and UTC timestamps across non-UTC session timezones 123ms
 ✓ tests/integration/authz.test.ts > Authorization & Auth Middleware (AUTHZ-01 to AUTHZ-04, AUTHZ-06, AUTHZ-07, AUTHZ-10) > AUTHZ-01: returns 401 UNAUTHENTICATED when no token is provided on all 9 protected routes 152ms
 ✓ tests/integration/authz.test.ts > Authorization & Auth Middleware (AUTHZ-01 to AUTHZ-04, AUTHZ-06, AUTHZ-07, AUTHZ-10) > AUTHZ-02: rejects malformed Authorization headers with 401 185ms
 ✓ tests/integration/authz.test.ts > Authorization & Auth Middleware (AUTHZ-01 to AUTHZ-04, AUTHZ-06, AUTHZ-07, AUTHZ-10) > AUTHZ-03: rejects expired token with 401 TOKEN_EXPIRED 95ms
 ✓ tests/integration/authz.test.ts > Authorization & Auth Middleware (AUTHZ-01 to AUTHZ-04, AUTHZ-06, AUTHZ-07, AUTHZ-10) > AUTHZ-04: rejects forged token signed with another secret with 401 154ms
 ✓ tests/integration/authz.test.ts > Authorization & Auth Middleware (AUTHZ-01 to AUTHZ-04, AUTHZ-06, AUTHZ-07, AUTHZ-10) > AUTHZ-06: user role cannot create events (403 FORBIDDEN) 69ms
 ✓ tests/integration/authz.test.ts > Authorization & Auth Middleware (AUTHZ-01 to AUTHZ-04, AUTHZ-06, AUTHZ-07, AUTHZ-10) > AUTHZ-07: user role cannot update, delete, or add seats (403 FORBIDDEN) 56ms
 ✓ tests/integration/authz.test.ts > Authorization & Auth Middleware (AUTHZ-01 to AUTHZ-04, AUTHZ-06, AUTHZ-07, AUTHZ-10) > AUTHZ-10: tampering with role claim in JWT payload fails signature check with 401 65ms
 ✓ tests/integration/health.test.ts > Health and skeleton routes (AUTHZ-11) > AUTHZ-11: GET /api/health returns 200 ok without a token 58ms
 ✓ tests/integration/health.test.ts > Health and skeleton routes (AUTHZ-11) > GET /api/health/ready returns 200 when ready and 503 when check fails 11ms
 ✓ tests/integration/health.test.ts > Health and skeleton routes (AUTHZ-11) > returns 404 NOT_FOUND in standard envelope for unknown routes 6ms
 ✓ tests/unit/errorHandler.test.ts > errorHandler > formats AppError into the standard error envelope 42ms
 ✓ tests/unit/errorHandler.test.ts > errorHandler > formats ZodError as 400 VALIDATION_ERROR with per-field details 8ms
 ✓ tests/unit/errorHandler.test.ts > errorHandler > translates Prisma P2002 unique violations into 409 CONFLICT 5ms
 ✓ tests/unit/errorHandler.test.ts > errorHandler > hides internal details on unexpected 500 errors 4ms
 ✓ tests/unit/eventSchemas.test.ts > Event validation schemas (EVT-06 to EVT-10) > EVT-06: rejects blank or >150-char name and venue 8ms
 ✓ tests/unit/eventSchemas.test.ts > Event validation schemas (EVT-06 to EVT-10) > EVT-07: rejects invalid prices and accepts 0 as a free event 1ms
 ✓ tests/unit/eventSchemas.test.ts > Event validation schemas (EVT-06 to EVT-10) > EVT-08: rejects invalid seat counts and accepts 0 1ms
 ✓ tests/unit/eventSchemas.test.ts > Event validation schemas (EVT-06 to EVT-10) > EVT-09: rejects unknown category 1ms
 ✓ tests/unit/eventSchemas.test.ts > Event validation schemas (EVT-06 to EVT-10) > EVT-10: rejects ambiguous/non-ISO dates and accepts full ISO timestamp with offset 0ms
 ✓ tests/unit/eventSchemas.test.ts > Event validation schemas (EVT-06 to EVT-10) > EVT-25: addSeatsSchema rejects seats above sanity bound (1000001) 0ms
 ✓ tests/unit/tokenService.test.ts > TokenService (AUTH-14) > AUTH-14: signs and verifies a valid token with sub, role, and exp 12ms
 ✓ tests/unit/tokenService.test.ts > TokenService (AUTH-14) > AUTH-14: throws TOKEN_EXPIRED for expired tokens 2ms
 ✓ tests/unit/tokenService.test.ts > TokenService (AUTH-14) > AUTH-14: throws UNAUTHENTICATED for tampered or wrong-secret tokens 3ms
 ✓ tests/unit/bookingService.test.ts > Money & BookingService boundaries (BK-03, BK-11, BK-12) > BK-03: computes exact decimal total without floating-point drift (19.99 * 3 = 59.97) 4ms
 ✓ tests/unit/bookingService.test.ts > Money & BookingService boundaries (BK-03, BK-11, BK-12) > BK-11 & BK-12: rejects booking at exact start time (409 EVENT_STARTED) and allows 1s before 7ms
 ✓ tests/unit/bookingService.test.ts > Money & BookingService boundaries (BK-03, BK-11, BK-12) > CAN-06: rejects cancel at exact event start time (409 EVENT_STARTED) and allows 1s before 1ms
 ✓ tests/unit/env.test.ts > parseEnv > parses a valid development environment and applies numeric PORT coercion 8ms
 ✓ tests/unit/env.test.ts > parseEnv > rejects missing DATABASE_URL 5ms
 ✓ tests/unit/env.test.ts > parseEnv > rejects missing or weak JWT_SECRET in production 1ms
 ✓ tests/unit/env.test.ts > parseEnv > defaults PORT to 3000 and JWT_EXPIRES_IN to 24h when omitted 0ms
 ✓ tests/unit/authMiddleware.test.ts > authorize middleware (AUTHZ-09) > AUTHZ-09: allows admin role when admin is required 3ms
 ✓ tests/unit/authMiddleware.test.ts > authorize middleware (AUTHZ-09) > AUTHZ-09: throws ForbiddenError when user lacks required role 1ms
 ✓ tests/unit/authMiddleware.test.ts > authorize middleware (AUTHZ-09) > AUTHZ-09: throws UnauthenticatedError when no user is attached 0ms
 ✓ tests/unit/authSchemas.test.ts > Auth validation schemas (AUTH-04 to AUTH-06) > AUTH-04: rejects invalid email format and names email field 5ms
 ✓ tests/unit/authSchemas.test.ts > Auth validation schemas (AUTH-04 to AUTH-06) > AUTH-05: rejects 7-character password and names password field 1ms
 ✓ tests/unit/authSchemas.test.ts > Auth validation schemas (AUTH-04 to AUTH-06) > AUTH-06: rejects password over 72 UTF-8 bytes and names password field 1ms
 ✓ tests/unit/eventService.test.ts > EventService (EVT-14) > EVT-14: excludes events starting at exact now and includes events starting 1s later 3ms

 Test Files  19 passed (19)
      Tests  106 passed (106)
   Start at  21:30:47
   Duration  38.40s (tests 72%, import 25%, worker 2%, transform 1%)

    Isolate  19 workers spawned · ~228ms startup each (spawn + environment, per file)
             at least ~4.11s faster with isolate: false — reuses workers across files instead of one per file

 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   96.14 |    85.71 |     100 |   96.12 |                   
 src               |   97.67 |    72.22 |     100 |   97.67 |                   
  app.ts           |   97.67 |    72.22 |     100 |   97.67 | 75                
 src/config        |     100 |     87.5 |     100 |     100 |                   
  env.ts           |     100 |     87.5 |     100 |     100 | 37                
 src/db            |     100 |    88.88 |     100 |     100 |                   
  prisma.ts        |     100 |      100 |     100 |     100 |                   
  prismaErrors.ts  |     100 |    88.88 |     100 |     100 | 9                 
 src/domain        |     100 |      100 |     100 |     100 |                   
  bookingPolicy.ts |     100 |      100 |     100 |     100 |                   
  clock.ts         |     100 |      100 |     100 |     100 |                   
  errors.ts        |     100 |      100 |     100 |     100 |                   
  money.ts         |     100 |      100 |     100 |     100 |                   
 src/middleware    |   84.74 |    75.67 |     100 |   84.48 |                   
  auth.ts          |   94.11 |       90 |     100 |   94.11 | 22                
  errorHandler.ts  |   72.41 |       68 |     100 |   71.42 | 49-55,69-85       
  validate.ts      |     100 |      100 |     100 |     100 |                   
 src/modules/auth  |    97.5 |       75 |     100 |    97.5 |                   
  ...Controller.ts |     100 |      100 |     100 |     100 |                   
  authMappers.ts   |     100 |       50 |     100 |     100 | 19                
  authRouter.ts    |     100 |      100 |     100 |     100 |                   
  authSchemas.ts   |     100 |      100 |     100 |     100 |                   
  authService.ts   |     100 |      100 |     100 |     100 |                   
  ...Repository.ts |   85.71 |       50 |     100 |   85.71 | 41                
 ...dules/bookings |     100 |    96.42 |     100 |     100 |                   
  ...Controller.ts |     100 |      100 |     100 |     100 |                   
  ...ingMappers.ts |     100 |      100 |     100 |     100 |                   
  ...Repository.ts |     100 |      100 |     100 |     100 |                   
  ...ingSchemas.ts |     100 |      100 |     100 |     100 |                   
  ...ingService.ts |     100 |       95 |     100 |     100 | 110               
  ...ingsRouter.ts |     100 |      100 |     100 |     100 |                   
 ...modules/events |   96.24 |       88 |     100 |   96.24 |                   
  ...Controller.ts |     100 |      100 |     100 |     100 |                   
  eventMappers.ts  |     100 |      100 |     100 |     100 |                   
  ...Repository.ts |    92.3 |    84.37 |     100 |    92.3 | 33,114,132,150    
  eventSchemas.ts  |   96.55 |    93.75 |     100 |   96.55 | 90                
  eventService.ts  |     100 |      100 |     100 |     100 |                   
  eventsRouter.ts  |     100 |      100 |     100 |     100 |                   
 src/services      |     100 |      100 |     100 |     100 |                   
  tokenService.ts  |     100 |      100 |     100 |     100 |                   
-------------------|---------|----------|---------|---------|-------------------
```

## Frontend Test Results & Coverage

```text
RUN  v5.1.2 C:/Users/54642/Downloads/event-ticket-booking-system/frontend
      Coverage enabled with v8

 ✓ src/lib/domain.test.ts > Frontend domain helpers (pure unit checks) > getBookability checks started before sold-out and respects exact boundary 15ms
 ✓ src/lib/domain.test.ts > Frontend domain helpers (pure unit checks) > calculateExactTotal and formatInr compute exact paise totals and Indian currency format 8ms
 ✓ src/lib/domain.test.ts > Frontend domain helpers (pure unit checks) > formatLocalDateTime includes timezone label 4ms
 ✓ src/lib/domain.test.ts > Frontend domain helpers (pure unit checks) > validateRegisterForm & validateAddSeats enforce client validation rules 3ms
 ✓ src/lib/domain.test.ts > Frontend domain helpers (pure unit checks) > validateEventForm rejects past event date and time 4ms
 ✓ src/features/bookings/myBookings.test.tsx > My Bookings Page (UI-14 to UI-16) > UI-15 (F-first): renders Cancel button ONLY when booking.canCancel is true 636ms
 ✓ src/features/events/bookingBehavior.test.tsx > EventCard & BookDialog F-first behavior (UI-09, UI-10, UI-11) > UI-09: sold-out event renders disabled Book button labelled "Sold out" 616ms
 ✓ src/features/bookings/myBookings.test.tsx > My Bookings Page (UI-14 to UI-16) > UI-14: displays booking rows newest first and shows empty state with link to dashboard 198ms
 ✓ src/features/events/bookingBehavior.test.tsx > EventCard & BookDialog F-first behavior (UI-09, UI-10, UI-11) > UI-10: started event is disabled ("Started") and future event disables automatically when clock passes start 128ms
 ✓ src/features/events/dashboard.test.tsx > Dashboard, Search & Booking flow (UI-06 to UI-08, UI-12, UI-13) > UI-06: renders loading skeleton, event cards, empty state, and working error retry 1112ms
 ✓ src/features/bookings/myBookings.test.tsx > My Bookings Page (UI-14 to UI-16) > UI-16: opens confirmation dialog, cancels booking on confirm, and handles 409 ALREADY_CANCELLED 907ms
 ✓ src/features/auth/registerPage.test.tsx > Registration Page (UI-01 to UI-03) > UI-01: validates name, email, and password client-side without calling API 1963ms
 ✓ src/features/auth/authFlow.test.tsx > Auth flow, session guard, and role navigation (UI-04, UI-05, UI-17) > UI-04: login saves token, shows user name & dashboard on success, shows generic error on failure 2141ms
 ✓ src/features/events/bookingBehavior.test.tsx > EventCard & BookDialog F-first behavior (UI-09, UI-10, UI-11) > UI-11: ticket stepper clamps between 1 and seatsAvailable, disables Confirm on invalid input, and shows exact total 1749ms
 ✓ src/features/events/dashboard.test.tsx > Dashboard, Search & Booking flow (UI-06 to UI-08, UI-12, UI-13) > UI-07: filters events via search API, blocks invalid range, and clears filters 1484ms
 ✓ src/features/admin/adminPage.test.tsx > Admin Console (UI-18 to UI-21) > UI-18: creates event and surfaces 409 EVENT_CODE_TAKEN inline on code field 2867ms
 ✓ src/features/auth/authFlow.test.tsx > Auth flow, session guard, and role navigation (UI-04, UI-05, UI-17) > UI-05: redirects signed-out user, keeps stored session, handles 401 expiry, and logout clears data 711ms
 ✓ src/features/auth/authFlow.test.tsx > Auth flow, session guard, and role navigation (UI-04, UI-05, UI-17) > UI-17: hides Admin link and redirects non-admin from /admin; shows Admin link and console to admin 142ms
 ✓ src/features/auth/registerPage.test.tsx > Registration Page (UI-01 to UI-03) > UI-02: calls register then login and lands on dashboard on success 1144ms
 ✓ src/features/events/dashboard.test.tsx > Dashboard, Search & Booking flow (UI-06 to UI-08, UI-12, UI-13) > UI-08 & UI-12: opens BookDialog, submits tickets, shows toast, and refreshes events 823ms
 ✓ src/features/admin/adminPage.test.tsx > Admin Console (UI-18 to UI-21) > UI-19: edits event with prefilled fields, read-only seats note, and omits seats from PUT body 868ms
 ✓ src/features/admin/adminPage.test.tsx > Admin Console (UI-18 to UI-21) > UI-20: handles 409 EVENT_HAS_BOOKINGS on delete by keeping event and showing inline reason 372ms
 ✓ src/features/auth/registerPage.test.tsx > Registration Page (UI-01 to UI-03) > UI-03: shows 409 EMAIL_TAKEN error on email field while preserving form values 880ms
 ✓ src/features/events/dashboard.test.tsx > Dashboard, Search & Booking flow (UI-06 to UI-08, UI-12, UI-13) > UI-13: handles 409 INSUFFICIENT_SEATS (drops stepper max) and 409 SOLD_OUT 925ms
 ✓ src/features/admin/adminPage.test.tsx > Admin Console (UI-18 to UI-21) > UI-21: adds seats and updates seatsAvailable and totalSeats in the list 436ms
 ✓ src/features/admin/adminPage.test.tsx > Admin Console (UI-18 to UI-21) > blocks creating an event with a past date and time client-side without calling API 835ms

 Test Files  7 passed (7)
      Tests  26 passed (26)
   Start at  21:31:28
   Duration  16.05s (environment 32%, setup 28%, tests 24%, import 12%, transform 2%, worker 2%)

 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   82.79 |    76.05 |   79.48 |   85.36 |                   
 src               |     100 |      100 |     100 |     100 |                   
  App.tsx          |     100 |      100 |     100 |     100 |                   
 src/api           |      76 |    61.81 |   66.66 |    87.5 |                   
  authApi.ts       |     100 |      100 |     100 |     100 |                   
  bookingsApi.ts   |     100 |      100 |     100 |     100 |                   
  client.ts        |      75 |    66.66 |      30 |   81.81 | 19-25,74,96       
  eventsApi.ts     |   73.91 |       50 |     100 |     100 | 32-40             
  types.ts         |       0 |        0 |       0 |       0 |                   
 src/components    |      80 |    81.13 |   69.23 |   86.36 |                   
  Badge.tsx        |     100 |      100 |     100 |     100 |                   
  Button.tsx       |     100 |      100 |     100 |     100 |                   
  EmptyState.tsx   |     100 |      100 |     100 |     100 |                   
  ErrorState.tsx   |     100 |      100 |     100 |     100 |                   
  Input.tsx        |     100 |      100 |     100 |     100 |                   
  Modal.tsx        |     100 |      100 |     100 |     100 |                   
  Navbar.tsx       |   64.28 |       75 |    37.5 |   69.23 | 70-88             
  Select.tsx       |     100 |    63.63 |     100 |     100 | 20-31             
  ...akeBanner.tsx |   66.66 |       50 |     100 |      50 | 3                 
  Skeleton.tsx     |     100 |      100 |     100 |     100 |                   
  Toast.tsx        |      75 |       60 |    62.5 |   91.66 | 22                
 ...features/admin |   74.19 |     65.9 |   77.08 |    75.2 |                   
  ...atsDialog.tsx |      68 |    58.33 |      75 |   70.83 | 31-35,43-44,84    
  AdminPage.tsx    |      76 |    56.25 |    64.7 |      76 | 56,81,133-149,243 
  ...entDialog.tsx |   66.66 |     62.5 |   71.42 |   70.58 | 23-25,32,78       
  ...ormDialog.tsx |   78.57 |    71.15 |   93.75 |   78.18 | 75-90,233         
 src/features/auth |   91.17 |    81.63 |     100 |   93.75 |                   
  AuthContext.tsx  |   87.09 |    80.95 |     100 |   91.22 | 33,43-44,48-49    
  Guards.tsx       |     100 |      100 |     100 |     100 |                   
  LoginPage.tsx    |   92.85 |       80 |     100 |   96.29 | 38                
  RegisterPage.tsx |   94.11 |       70 |     100 |   93.75 | 41-44             
 ...tures/bookings |   90.62 |    76.47 |   84.61 |   89.65 |                   
  CancelDialog.tsx |    91.3 |    71.42 |   85.71 |   90.47 | 44,77             
  ...kingsPage.tsx |   88.88 |       80 |   83.33 |    87.5 | 48                
 ...eatures/events |    82.5 |    82.03 |   72.72 |   83.03 |                   
  BookDialog.tsx   |   94.33 |    82.22 |    92.3 |      94 | 64-66,159         
  ...boardPage.tsx |      85 |    75.67 |   81.81 |   88.23 | 87,121            
  EventCard.tsx    |   85.71 |      100 |   66.66 |   85.71 | 82                
  ...ilsDialog.tsx |   33.33 |       50 |   33.33 |      20 | 25-56             
  FilterBar.tsx    |   70.58 |    84.37 |   57.14 |   72.72 | ...91,111,135-141 
 src/lib           |   87.17 |    81.53 |     100 |   86.66 |                   
  bookability.ts   |     100 |      100 |     100 |     100 |                   
  dates.ts         |     100 |      100 |     100 |     100 |                   
  money.ts         |   85.71 |       50 |     100 |   85.71 | 21                
  useNow.ts        |     100 |      100 |     100 |     100 |                   
  validators.ts    |   82.69 |    81.03 |     100 |   82.69 | ...64,67,71,77,89 
-------------------|---------|----------|---------|---------|-------------------
```
