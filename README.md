# Queue: Event Ticket Booking System

A full-stack event ticket booking app built test-first for the Incubyte TDD kata.
Users browse and search upcoming events, book tickets and cancel bookings; admins
create, edit and delete events and add seats. The UI follows my own Figma design ("Queue").

| Layer | Stack |
|---|---|
| Backend | Node.js, TypeScript, Express 5, Prisma 7, PostgreSQL (Neon), JWT, zod |
| Backend tests | Jest, Supertest (against a real test database) |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, React Router 7 |
| Frontend tests | Vitest, React Testing Library |

## Features

- **Auth:** register and log in (bcrypt-hashed passwords, JWT), roles `USER` / `ADMIN`.
- **Events:** list upcoming events (`startsAt > now`), search by name, venue or city, city, category, date range and price range, sort by date or price.
- **Smart search:** type a sentence such as *"comedy in London under $50 this weekend"*. A rule-based, test-driven parser turns it into the normal search filters (category, city, price range, date range, leftover words as text) and the UI shows how it was understood. No external AI service is used.
- **Bookings:** book N tickets (seats decrease), list my bookings, cancel my booking (seats return).
- **Admin:** create, update and delete events and add seats.
- **UI:** Welcome, Log in and Sign up, featured carousel with animated transitions, Discover grid, Search with filters and smart search, Book tickets, **Choose your seats** (seat map with hold timer), **Payment** (choose or add a saved card), "You're going!" ticket, My tickets (Upcoming and Past tabs, cancel confirmation), account pages (Profile, Payment methods, Notifications, Security, Help center) and admin screens.
- **Booking flow:** Get tickets → choose quantity → choose seats → payment → confirmation ticket.
- **Poster-to-ticket (centrepiece):** the event's artwork expands from its Discover card into the booking page (with date, venue, price and seats left on it), follows the order through seats and payment, and lands as the left panel of the ticket, which folds open with the real booking reference. It's built with the View Transitions API and shared `view-transition-name`s, each artist has their own colour palette, and users with *reduce motion* get a simple fade. Browsers without support navigate normally.
- **Useful calendar:** days with events are marked. Picking an empty day suggests the next day with events, and one click jumps there.
- **Last-seat race:** if two people try to book the last seat, the database transaction lets exactly one through (covered by a backend test), and the other person sees a clear "Sorry, those seats just went" screen.

> **Demo-only parts:** the payment step does **not** charge cards (only brand, last 4 digits and expiry are kept, in the browser), and seat choice is a front-end feature: the API books a number of tickets at one price, as the brief specifies. Account settings (phone, notification preferences, saved cards) are stored per user in the browser because the brief's API does not include them.

### Business rules (all covered by tests)

- Event codes are unique, compared case-insensitively (stored trimmed and uppercase).
- Tickets must be a whole number ≥ 1 and ≤ seats available. Invalid requests are rejected and seats do not change.
- Events that have started (`startsAt <= now`) cannot be booked.
- Each booking stores the user, the event, the tickets, `totalPrice` (price at booking time × tickets), `bookedAt` and a status (`CONFIRMED` / `CANCELLED`).
- Only the booking's owner can cancel it (admins included), only before the event starts, and only once. Cancelling returns the seats.
- Booking and cancelling run in **database transactions with conditional updates**, so concurrent requests can never oversell seats or return them twice (tested with two simultaneous bookings for the last seat).
- Deleting an event that has bookings is blocked (409), to preserve booking history.

## API

All endpoints except auth require `Authorization: Bearer <token>`. Errors are returned as `{ "message": "..." }`.

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/auth/register` | public |
| POST | `/api/auth/login` | public |
| GET | `/api/events` | user |
| GET | `/api/events/search?q=&city=&category=&from=&to=&minPrice=&maxPrice=&sort=date\|price` | user |
| GET | `/api/events/smart-search?q=comedy in london under $50` | user |
| GET | `/api/events/:id` | user |
| POST | `/api/events` | admin |
| PUT | `/api/events/:id` | admin |
| DELETE | `/api/events/:id` | admin |
| POST | `/api/events/:id/add-seats` `{ "seats": 50 }` | admin |
| POST | `/api/events/:id/book` `{ "tickets": 2 }` | user |
| GET | `/api/bookings/me` | user |
| POST | `/api/bookings/:id/cancel` | owner |

Date-only search values (`YYYY-MM-DD`) are read in **UTC**: `from` is the start of that day and `to` is the end of that day, so the whole selected day is included.

## Running locally

**Requirements:** Node.js 20 or newer and a PostgreSQL database. I used two free [Neon](https://neon.tech) databases, one for development and one for tests.

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env      # then fill in the values below
npx prisma migrate deploy # create the tables
npm run db:seed           # admin, demo user and sample events
npm run dev               # http://localhost:4000
```

`backend/.env`:

| Variable | Purpose |
|---|---|
| `PORT` | API port (default 4000) |
| `DATABASE_URL` | Pooled connection used by the app |
| `DIRECT_DATABASE_URL` | Direct connection used by Prisma migrations |
| `TEST_DATABASE_URL` / `TEST_DIRECT_DATABASE_URL` | Separate database for the test suite (it is wiped between tests) |
| `JWT_SECRET` | Secret used to sign tokens (`openssl rand -hex 32`) |

Seeded accounts:

- **Admin:** `admin@queue.dev` / `Admin@12345`
- **User:** `demo@queue.dev` / `Demo@12345`

All seeded artists, events and venues are fictional. All events use free concert photos from [Unsplash](https://unsplash.com/license) (stages and crowds, no identifiable artists):
[1](https://images.unsplash.com/photo-1778694277291-8369c5afb8aa), [2](https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3), [3](https://images.unsplash.com/photo-1514525253161-7a46d19cd819), [4](https://images.unsplash.com/photo-1563841930606-67e2bce48b78). Events without an image fall back to a generated illustration.

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env      # VITE_API_URL=http://localhost:4000/api
npm run dev               # http://localhost:5173
```

## Tests

```bash
cd backend && npm test             # applies migrations to the test DB, then runs Jest
cd backend && npm run test:coverage
cd frontend && npm test            # Vitest
```

- **Backend:** 152 tests across auth, route protection, events (create, list, search, smart search, get, update, delete, add seats) and bookings (book, my bookings, cancel). They run against a real PostgreSQL test database, not mocks. Time-dependent rules use an injectable `clock.now()` so "now" can be fixed in tests.
- **Frontend:** 10 tests for the UI rules: the Book button is disabled with "Sold out" or "Event ended", and Cancel only shows for confirmed, upcoming bookings.

**Latest run:** backend **152/152 passing** (≈95% statement coverage), and frontend **10/10 passing**. See [docs/test-report.md](docs/test-report.md) for the full output.

### TDD workflow

The git history follows **red → green** (and refactor where needed): every feature starts with a `test(...)` commit that fails, followed by a `feat(...)` commit that makes it pass. Some guard tests passed immediately because earlier code already covered them; for those I deliberately broke the code to prove each test could fail, and noted that in the commit message. For the later backend features I used [`backend/scripts/tdd-cycle.sh`](backend/scripts/tdd-cycle.sh), which hides the new source code, **checks that the tests fail**, commits the tests, restores the code, **checks that everything passes**, and commits the implementation.

## Project structure

```
backend/
  prisma/            schema, migrations, seed
  src/
    lib/             prisma client, jwt, errors, clock, validation helpers
    middleware/      requireAuth / requireAdmin, zod body and query validation, error handler
    modules/         auth, events (incl. smart-search parser), bookings (routes → controller → service)
  tests/             Jest + Supertest suites and helpers
frontend/
  src/
    lib/             API client, shared rules (bookingBlockReason, canCancel), formatting
    auth/            AuthContext (token + user)
    components/      design-system primitives, layout, event card and art
    pages/           Welcome, Auth, Featured carousel, Discover, Search, Book, Select seats, Checkout, Confirmation, My tickets, account/, admin/
prompts/             AI chat history (unedited exports)
```

## Design decisions

- **Layered backend:** routes → controller (HTTP) → service (business rules) → Prisma. Validation lives in zod schemas, and errors are typed (`ValidationError`, `ConflictError`, `NotFoundError`…) and mapped to HTTP by one middleware.
- **Money** is stored as `Decimal(10,2)` and returned to clients as JSON numbers.
- **Upcoming** means `startsAt > now`. An event starting exactly now counts as started, for both listing and booking.
- **Generic login error** ("Invalid email or password") so accounts cannot be discovered.
- **Unknown request fields are stripped,** so clients cannot set `id` or `createdAt` (mass assignment).
- **No real people's photos:** events use free Unsplash stage and crowd photos, with a generated illustration as the fallback in the Figma "artist art" style, and admins can set an `imageUrl` per event.

## Demo

<!-- Drag the demo video into this section on github.com (Edit README) to embed it here. -->

The demo shows the poster-to-ticket flow, then two browser sessions racing for the **last seat**: one gets the ticket, and the other sees the sold-out screen.




https://github.com/user-attachments/assets/b501a918-b054-47ae-b591-3b181e2fc7b1

| **Welcome** <img width="1436" height="799" alt="Screenshot 2026-12-12 at 4 40 42 PM" src="https://github.com/user-attachments/assets/aaab66a4-4399-4c6d-b92c-e314bf6f100d" />
 | **Featured carousel** <img width="1438" height="806" alt="Screenshot 2026-12-12 at 4 40 54 PM" src="https://github.com/user-attachments/assets/5a4f3465-c302-4635-ba69-73a8ec023906" />
 |
| **Discover** <img width="1415" height="801" alt="Screenshot 2026-12-12 at 4 41 11 PM" src="https://github.com/user-attachments/assets/5656d4fa-87f7-4e9b-9b4a-f834c065b599" />
 |
| **Book tickets (poster)** <img width="1430" height="813" alt="Screenshot 2026-12-12 at 4 41 23 PM" src="https://github.com/user-attachments/assets/c78542f2-211b-432c-b8dd-f8dc2aff1263" />
 | **Choose your seats** <img width="1437" height="806" alt="Screenshot 2026-12-12 at 4 41 40 PM" src="https://github.com/user-attachments/assets/03f7c9d5-cdb3-45fb-bb0f-49d6a44cf702" />
 |
| **Payment** <img width="1440" height="723" alt="Screenshot 2026-12-12 at 4 41 53 PM" src="https://github.com/user-attachments/assets/b75d0327-86f2-4ab9-81c1-c7d43cbf65a0" />
 | **Ticket** <img width="1440" height="803" alt="Screenshot 2026-12-12 at 4 42 03 PM" src="https://github.com/user-attachments/assets/464380d4-162a-4a5a-a71b-e5098bca121f" />
|
| **My tickets** <img width="1440" height="810" alt="Screenshot 2026-12-12 at 4 42 23 PM" src="https://github.com/user-attachments/assets/74ba4834-0468-4442-a789-875f98658ac3" />
 | **Admin** <img width="1436" height="796" alt="Screenshot 2026-12-12 at 5 01 23 PM" src="https://github.com/user-attachments/assets/2ba7a561-48de-4e1d-b6a2-d5845d0fbe57" /> 
 |


## My AI Usage

### Tools I used

- **Claude** (Anthropic), in the Claude desktop app (Cowork), connected to my project folder, my Figma file and my Neon account.

### How I used it

- **Planning:** summarising the assessment brief, comparing it with my Figma design and finding conflicts (ticket tiers, a service fee and a payment step that the spec doesn't allow). I then changed my Figma design to fit the spec.
- **Test cases:** I wrote the rules and edge cases for each feature in plain English (for example, boundary values and case-insensitive codes), and Claude turned them into Jest and Supertest tests.
- **Implementation:** Claude wrote the implementation for each red test, and I reviewed and ran every step before committing.
- **Debugging and tooling:** TypeScript 7 breaking ts-jest (pinned to v6), Prisma 7 configuration, and the Neon database setup.
- **Verification:** mutation checks that deliberately break code to prove guard tests can fail.
- **Frontend:** translating my Figma components (tokens, buttons, chips, cards, carousel) into React and Tailwind.

### Reflection

Writing the test cases in plain English and having Claude turn them into Jest and Supertest tests saved me the most time. I changed my Figma design after checking it against the brief because I had included ticket tiers, a service fee, and a payment step that the assessment didn’t allow. I also had to pin TypeScript to version 6 when version 7 broke ts-jest. Next time, I’d settle the scope before building the UI and spend more time reading the generated code before committing it.

Every commit where AI helped includes a `Co-authored-by` trailer. The full, unedited chat history is in [`prompts/`](prompts/).
