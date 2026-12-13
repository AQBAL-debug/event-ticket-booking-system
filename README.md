# Stubs — Event Ticket Booking System

A full-stack ticket booking app built test-first for the Incubyte TDD kata. Users register, browse and search upcoming events, book tickets and manage their bookings. Admins create, edit and delete events and add seats.

| | |
|---|---|
| **Backend** | Node.js · TypeScript · Express 5 · SQLite (better-sqlite3) · JWT · zod |
| **Frontend** | React 19 · TypeScript · Vite · Tailwind CSS 4 · React Router |
| **Tests** | Jest + Supertest (API) · Vitest + Testing Library (UI) |

![Events dashboard](docs/screenshots/02-events.png)

---

## Contents

- [Features](#features)
- [Running it locally](#running-it-locally)
- [API reference](#api-reference)
- [Business rules](#business-rules)
- [Architecture](#architecture)
- [Testing](#testing)
- [Screenshots](#screenshots)
- [My AI Usage](#my-ai-usage)

---

## Features

**Everyone (logged in)**
- Register and log in; the session survives a page refresh.
- See all upcoming events, soonest first.
- Search by name, filter by category chips, and open the filter panel for venue, date range and price range.
- Book tickets: pick a count, see the total update live, confirm. The **Book** button is disabled (and says why) when an event is sold out or has started.
- **My Bookings**: upcoming and past/cancelled tabs, with **Cancel** on every booking that can still be cancelled.

**Admins**
- **Manage events**: create, edit and delete events, and add seats, with a quick summary of upcoming events, seats on sale and sold-out events.

---

## Running it locally

**Prerequisites:** Node.js 20 or newer (built and tested on Node 22) and npm. No database server is needed: SQLite stores everything in a file.

### 1. Backend (API on http://localhost:4000)

```bash
cd backend
npm install
npm run seed      # optional: adds 8 sample upcoming events
npm run dev       # starts the API with auto-reload
```

On first start the API creates `backend/data/tickets.db` and an admin account.

| Environment variable | Default | Purpose |
|---|---|---|
| `PORT` | `4000` | API port |
| `JWT_SECRET` | dev-only value (a warning is printed) | Secret used to sign tokens. **Set this in any real deployment.** |
| `DATABASE_FILE` | `backend/data/tickets.db` | SQLite file location |
| `ADMIN_EMAIL` | `admin@tickets.local` | Admin account created on startup |
| `ADMIN_PASSWORD` | `admin123` | Its password |
| `CORS_ORIGIN` | any origin | Comma-separated allowed origins |

For production: `npm run build && npm start`.

### 2. Frontend (app on http://localhost:5173)

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. The dev server forwards `/api` requests to the backend on port 4000. To point a production build at an API elsewhere, set `VITE_API_URL` (for example `VITE_API_URL=https://api.example.com npm run build`).

### 3. Log in

- **Admin:** `admin@tickets.local` / `admin123` (or your `ADMIN_EMAIL` / `ADMIN_PASSWORD`)
- **User:** register a new account from the login page. Registration always creates a regular user; there is no way to make yourself an admin.

---

## API reference

All endpoints except `/api/auth/*` and `/api/health` need `Authorization: Bearer <token>`. Errors are returned as `{ "error": "message" }`.

| Method | Path | Who | Description |
|---|---|---|---|
| POST | `/api/auth/register` | anyone | `{ name, email, password }` → `201 { token, user }` |
| POST | `/api/auth/login` | anyone | `{ email, password }` → `{ token, user }` |
| GET | `/api/events` | user | Upcoming events, soonest first |
| GET | `/api/events/search` | user | Query: `name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice` |
| GET | `/api/events/:id` | user | One event |
| POST | `/api/events` | admin | Create an event |
| PUT | `/api/events/:id` | admin | Update any subset of fields |
| DELETE | `/api/events/:id` | admin | Delete an event (and its bookings) |
| POST | `/api/events/:id/book` | user | `{ "tickets": 2 }` → `201` booking |
| POST | `/api/events/:id/add-seats` | admin | `{ "seats": 50 }` → updated event |
| GET | `/api/bookings/me` | user | Caller's bookings with event details, newest first |
| POST | `/api/bookings/:id/cancel` | owner | Cancel a booking |

**Event fields:** `id`, `code` (unique, stored upper-case), `name`, `venue`, `category` (`concert`, `conference`, `sports`, `theatre`, `comedy`, `festival`), `description` (optional), `date` (ISO-8601), `price`, `seatsAvailable`.

**Booking fields:** `id`, `userId`, `eventId`, `tickets`, `totalPrice`, `bookedAt`, `status` (`confirmed` or `cancelled`).

Status codes: `400` invalid input or a broken business rule, `401` not logged in, `403` not allowed, `404` not found, `409` duplicate event code or email.

---

## Business rules

Each rule below is covered by tests in [`backend/tests`](backend/tests).

| Rule | How it is enforced |
|---|---|
| **Unique event code** | Checked on create and update (an event can keep its own code). The database also has a `UNIQUE` constraint. `409` with a clear message. |
| **Ticket count** | Must be a whole number ≥ 1 and ≤ seats available. Strings, decimals, 0 and negatives are rejected with `400` and seats stay unchanged. |
| **No past events** | An event can't be booked from its exact start time onwards. |
| **Booking record** | Stores user, event, tickets, total price (price *at booking time* × tickets), booked-at time and status. Later price changes don't affect existing bookings. |
| **Cancellation** | Owner only (`403` otherwise), before the event starts, and only once. Cancelling returns the tickets to the event. |
| **No overselling** | Seats are taken with a conditional `UPDATE … WHERE seats_available >= n` inside a transaction, so two requests can never sell the same last seat. |

Choices the brief left open:
- **Deleting an event** also deletes its bookings (`ON DELETE CASCADE`). The admin UI warns about this before deleting.
- **Search** only returns upcoming events, like the main list. A date-only `to` value covers that whole day.
- **Event dates** may be set in the past by an admin (for example to correct a mistake); such events simply stop appearing and can't be booked.

---

## Architecture

```
backend/src
├── app.ts              composition root: wires repositories → services → routes
├── server.ts           entry point (env config, admin bootstrap, listen)
├── seed.ts             sample data
├── db/database.ts      schema and connection
├── repositories/       SQL only: users, events, bookings
├── services/           business rules: AuthService, EventService, BookingService
├── routes/             HTTP only: parse input, call a service, send JSON
├── middleware/         authenticate, requireAdmin, error handler
├── validation/         zod schemas for every request body and query
├── errors.ts           domain errors that carry their HTTP status
└── money.ts            rounding to cents
```

- **Layers with one job each.** Routes know HTTP but not SQL, services know the rules but not Express, and repositories know SQL but not the rules. Services throw domain errors (`ValidationError`, `ForbiddenError` and so on), and one error handler turns them into responses.
- **Dependency injection.** `createApp({ db, jwtSecret, now })` receives its database and its clock. Tests pass an in-memory SQLite database and a clock they can move forward, which is how "event has started" and "upcoming only" are tested without waiting for real time to pass.
- **Frontend.** `api/client.ts` is the only place that calls `fetch`. `lib/eventRules.ts` holds pure, unit-tested functions that mirror the server's rules so buttons can be disabled up front, while the server stays the source of truth. Pages hold their own state; `AuthContext` and `ToastContext` cover what is shared.

---

## Testing

```bash
cd backend && npm test                   # 86 API tests
cd backend && npm run test:coverage      # with coverage report (coverage/index.html)
cd frontend && npm test                  # 20 UI tests
```

The backend tests are integration tests: each one builds a fresh app on its own in-memory SQLite database and calls it over HTTP with Supertest, so every test runs the real routing, validation, services and SQL.

**Results:** backend 86/86 passing with 100% line coverage (98.9% of statements, 93.9% of branches); frontend 20/20 passing. The full output is in **[docs/TEST_REPORT.md](docs/TEST_REPORT.md)**.

### TDD in the commit history

The backend was built one feature at a time: a commit with failing tests, then the commit that makes them pass, then refactoring once the tests were green.

```
test(auth): add failing tests for register, login and protected routes        RED
feat(auth): implement registration, login and JWT authentication              GREEN
test(events): add failing tests for admin event management                    RED
feat(events): implement admin event CRUD with unique event codes              GREEN
test(events): add failing tests for event search                              RED
feat(events): implement event search by name, venue, category, date and price GREEN (+ refactor of listing onto search)
test(bookings): add failing tests for booking, add-seats, my bookings, cancel RED
feat(bookings): implement booking, add-seats, my bookings and cancellation    GREEN
refactor: extract roundToCents helper for money calculations                  REFACTOR
```

The frontend's rule functions and components followed the same pattern. Run `git log --oneline` to see the full history.

---

## Screenshots

| | |
|---|---|
| **Login** ![Login](docs/screenshots/01-login.png) | **Events dashboard** ![Events](docs/screenshots/02-events.png) |
| **Category filter** ![Filter](docs/screenshots/03-search-filter.png) | **Booking dialog** ![Book](docs/screenshots/04-book-dialog.png) |
| **My Bookings** ![My bookings](docs/screenshots/05-my-bookings.png) | **Admin: manage events** ![Admin](docs/screenshots/06-admin.png) |
| **Admin: new event** ![New event](docs/screenshots/07-admin-new-event.png) | **Mobile** ![Mobile](docs/screenshots/08-mobile-events.png) |

---

## My AI Usage

> ✏️ **To the author:** this section describes how Claude Code was used, based on what happened in the session. Review it and rewrite it in your own words, especially the reflection, before you submit. You will be asked about it in the interview.

### Tools used

- **Claude Code** (Anthropic's coding agent, Claude Opus 5.5 model, in the VS Code extension): the only AI tool used. Every AI-assisted commit has a `Co-authored-by: Claude Opus 5.5 <noreply@anthropic.com>` trailer.

### How I used it

- **Reading the brief and planning:** I gave Claude the assessment PDF. It summarised the requirements, noticed that my project folder was inside an existing git repository in my home folder (the brief requires a fresh repository), and proposed the stack and folder layout. I approved the plan before any code was written.
- **Writing tests first:** for each feature Claude drafted the failing tests from the business rules. I checked them against the brief, for example that the ticket count must be a *whole number* ≥ 1, that cancelling is only allowed *before* the event starts, and that booking at the exact start time counts as started.
- **Implementing:** Claude wrote the code that made each set of tests pass, and each step was committed separately so the red → green history is visible.
- **Refactoring and coverage:** Claude found the duplicated rounding code (refactor commit) and listed the paths the coverage report showed as untested, which became the edge-case tests.
- **Frontend and design:** Claude built the React UI and the ticket-stub design, and wrote the component tests.
- **Debugging:** Claude ran the real app, took screenshots with a headless browser and found three bugs the unit tests had missed: Tailwind 4 rejecting `@apply` on custom classes, the booking dialog closing immediately under React StrictMode, and the seed script using UTC hours. Each fix is its own commit.
- **Documentation:** Claude drafted this README and the test report.

### Reflection

*(Replace with your own view. Some questions to answer: What did AI speed up most? Where did you have to correct it or check it carefully? What would you do differently?)*

- Writing tests first gave the AI a precise target, and gave me a quick way to check its code without reading every line first.
- The bugs that reached the running app (StrictMode double effects, a Tailwind 4 breaking change) were ones the unit tests could not catch. Running the real app and looking at it still mattered.
- …

### Chat history

The complete, unedited Claude Code session is exported in [`prompts/`](prompts/).
