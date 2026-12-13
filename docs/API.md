# Eventix REST API Reference

Base URL (production): `https://event-ticket-booking-api-oa92.onrender.com/api`  
Base URL (local): `http://localhost:3000/api`

Protected routes require `Authorization: Bearer <token>` (HS256 JWT issued by `/api/auth/login`, `/api/auth/google`, or `/api/auth/demo`).

---

## Complete Endpoints Table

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
