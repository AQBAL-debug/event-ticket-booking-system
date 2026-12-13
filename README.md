# Stubs — Event Ticket Booking System

Stubs is a full-stack Event Ticket Booking System developed as part of the **Incubyte TDD Kata Assessment**.

The application allows users to discover upcoming events, search and filter events, book tickets, and manage their reservations. Administrators can create, update and delete events and manage seat availability.

My objective was to develop a functional, maintainable and user-friendly application while following Test-Driven Development, clean coding practices, and responsible AI-assisted development.

![Events dashboard](docs/screenshots/02-events.png)

## Technology Stack

| Component | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, React Router |
| Backend | Node.js, TypeScript, Express 5 |
| Database | SQLite, better-sqlite3 |
| Authentication | JWT |
| Validation | Zod |
| Backend Testing | Jest, Supertest |
| Frontend Testing | Vitest, Testing Library |
| Version Control | Git, GitHub |
| Development Environment | Visual Studio Code |
| AI Assistance | Claude Code, ChatGPT |

## Table of Contents

- [Features](#features)
- [Running Locally](#running-locally)
- [API Reference](#api-reference)
- [Business Rules](#business-rules)
- [Architecture](#architecture)
- [Testing](#testing)
- [Test-Driven Development](#test-driven-development)
- [Screenshots](#screenshots)
- [My AI Usage](#my-ai-usage)
- [Learning Outcomes](#learning-outcomes)

---

## Features

### User Features

- Secure user registration and login.
- Persistent authentication across page refreshes.
- Browse upcoming events in chronological order.
- Search events by name.
- Filter events by venue, category, date range and price.
- View available seats and ticket prices.
- Book multiple tickets with real-time price calculation.
- View upcoming, past and cancelled bookings.
- Cancel eligible bookings before the event starts.
- Automatic seat restoration after cancellation.
- Responsive interface for desktop and mobile devices.

### Administrator Features

- Create new events.
- Edit existing event details.
- Delete events.
- Add available seats.
- View upcoming events and sold-out events.
- Monitor available seat inventory.
- Role-based access control.

---

## Running Locally

### Prerequisites

- Node.js 20 or newer (developed and tested using Node.js 22)
- npm
- Git

No external database server is required because the application uses SQLite.

### 1. Backend Setup

Open a terminal and execute:

```bash
cd backend
npm install
npm run seed
npm run dev
```

The seed command is optional and adds eight sample upcoming events.

The backend runs at:

http://localhost:4000

On the first startup, the application automatically creates the SQLite database and a default administrator account.

### Environment Variables

| Variable | Default | Description |
|---|---|---|
| PORT | 4000 | Backend server port |
| JWT_SECRET | Development-only value | JWT signing secret |
| DATABASE_FILE | backend/data/tickets.db | SQLite database location |
| ADMIN_EMAIL | admin@tickets.local | Default administrator email |
| ADMIN_PASSWORD | admin123 | Default administrator password |
| CORS_ORIGIN | Any origin | Allowed frontend origins |

For production environments, configure a strong JWT secret, secure administrator credentials and restricted CORS origins.

### Production Backend Build

```bash
npm run build
npm start
```

### 2. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

The frontend runs at:

http://localhost:5173

The Vite development server forwards API requests to the backend running on port 4000.

For production builds, the backend URL can be configured using `VITE_API_URL`.

### 3. Demo Login

**Administrator**

- Email: admin@tickets.local
- Password: admin123

These credentials are intended only for local development and demonstration.

**Regular User**

Register a new account using the registration page. Public registration creates regular users only.

---

## API Reference

All protected endpoints require a valid JWT token.

```http
Authorization: Bearer <token>
```

### Authentication APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/auth/register | Register a new user |
| POST | /api/auth/login | Authenticate a user |

### Event APIs

| Method | Endpoint | Access |
|---|---|---|
| GET | /api/events | Authenticated user |
| GET | /api/events/search | Authenticated user |
| GET | /api/events/:id | Authenticated user |
| POST | /api/events | Admin |
| PUT | /api/events/:id | Admin |
| DELETE | /api/events/:id | Admin |

### Booking APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/events/:id/book | Book event tickets |
| POST | /api/events/:id/add-seats | Admin adds available seats |
| GET | /api/bookings/me | Retrieve personal bookings |
| POST | /api/bookings/:id/cancel | Cancel an owned booking |

### Event Search Parameters

- name
- venue
- category
- from
- to
- minPrice
- maxPrice

### Event Data

Each event contains:

- id
- code
- name
- venue
- category
- description
- date
- price
- seatsAvailable

Supported event categories include concerts, conferences, sports, theatre, comedy and festivals.

### Booking Data

Each booking contains:

- id
- userId
- eventId
- tickets
- totalPrice
- bookedAt
- status

### HTTP Status Codes

| Status | Meaning |
|---|---|
| 200 | Successful request |
| 201 | Resource created successfully |
| 400 | Invalid input or business rule violation |
| 401 | Authentication required |
| 403 | Access forbidden |
| 404 | Resource not found |
| 409 | Duplicate event code or email |

---

## Business Rules

The application enforces the following rules to maintain consistency and reliability.

| Business Rule | Implementation |
|---|---|
| Unique event code | Validated during creation and updates, with a database UNIQUE constraint. |
| Valid ticket quantity | Only positive whole numbers are accepted. |
| Seat availability | Bookings cannot exceed the number of available seats. |
| Event timing | Events cannot be booked once they have started. |
| Booking price | The ticket price at booking time is preserved. |
| Booking ownership | Only the booking owner can cancel a reservation. |
| Cancellation deadline | Bookings can only be cancelled before the event starts. |
| Duplicate cancellation | A booking cannot be cancelled more than once. |
| Seat restoration | Cancelled tickets are returned to available inventory. |
| Concurrent bookings | Conditional database updates and transactions prevent overselling. |

### Additional Implementation Decisions

- Deleting an event also removes its associated bookings using cascading deletion. The administrator receives a warning before deletion.
- Event search returns upcoming events only.
- Date-only upper search limits include the entire selected day.
- Administrators can correct event dates, including setting past dates, but past events cannot be booked.
- Monetary calculations are rounded consistently to cents.

---

## Architecture

The backend follows a layered architecture with separation of concerns.

```text
React Frontend
      |
      v
REST API - Express
      |
      v
Routes and Middleware
      |
      v
Business Logic - Services
      |
      v
Repositories
      |
      v
SQLite Database
```

### Backend Structure

```text
backend/src/
├── app.ts
├── server.ts
├── seed.ts
├── db/
│   └── database.ts
├── repositories/
├── services/
├── routes/
├── middleware/
├── validation/
├── errors.ts
└── money.ts
```

### Architectural Principles

**Separation of Concerns**

Routes handle HTTP requests, services enforce business rules, and repositories manage database operations.

**Dependency Injection**

The application receives its database, JWT secret and clock through dependency injection. This makes it possible to test time-dependent business rules using controlled clocks and isolated in-memory databases.

**Centralized Error Handling**

Domain-specific errors are converted into consistent HTTP responses through centralized middleware.

**Input Validation**

Zod schemas validate incoming request bodies and query parameters.

**Frontend Organization**

The frontend uses a centralized API client, reusable components, authentication context, notification context and dedicated event validation utilities.

The backend remains the source of truth for business rule enforcement.

---

## Testing

Testing is an important part of this project. Both backend functionality and frontend behaviour are covered by automated tests.

### Backend Tests

```bash
cd backend
npm test
```

### Backend Coverage

```bash
npm run test:coverage
```

The coverage report is generated at `coverage/index.html`.

### Frontend Tests

```bash
cd frontend
npm test
```

### Recorded Test Results

| Metric | Result |
|---|---|
| Backend tests | 86/86 passed |
| Frontend tests | 20/20 passed |
| Total tests | 106 |
| Total passed | 106 |
| Failed tests | 0 |
| Backend line coverage | 100% |
| Backend statement coverage | 98.9% |
| Backend branch coverage | 93.9% |

The detailed test execution report is available at:

[View Test Report](docs/TEST_REPORT.md)

### Major Test Scenarios

- User registration and authentication.
- Invalid login credentials.
- Duplicate user registration.
- Protected route access.
- Administrator authorization.
- Event creation, updates and deletion.
- Duplicate event code validation.
- Event search and filtering.
- Successful ticket booking.
- Invalid ticket quantities.
- Insufficient seat availability.
- Booking after an event starts.
- Booking ownership validation.
- Booking cancellation.
- Duplicate cancellation prevention.
- Automatic seat restoration.
- Frontend component behaviour.

Backend integration tests use isolated in-memory SQLite databases and Supertest to exercise the actual API, validation, business logic and database operations.

---

## Test-Driven Development

The project follows the Red-Green-Refactor methodology.

### Red

Write failing tests that define the expected functionality and business rules.

### Green

Implement the functionality required to make the tests pass.

### Refactor

Improve code organization, readability and maintainability while keeping the tests passing.

### Development History

```text
test(auth): add failing tests for register, login and protected routes

feat(auth): implement registration, login and JWT authentication

test(events): add failing tests for admin event management

feat(events): implement admin event CRUD with unique event codes

test(events): add failing tests for event search

feat(events): implement event search by name, venue, category, date and price

test(bookings): add failing tests for booking, add-seats, my bookings, cancel

feat(bookings): implement booking, add-seats, my bookings and cancellation

refactor: extract roundToCents helper for money calculations
```

The development sequence can be inspected through the Git commit history.

```bash
git log --oneline
```

---

## Screenshots

### Login Page

![Login](docs/screenshots/01-login.png)

### Events Dashboard

![Events Dashboard](docs/screenshots/02-events.png)

### Search and Category Filtering

![Search and Filters](docs/screenshots/03-search-filter.png)

### Ticket Booking

![Ticket Booking](docs/screenshots/04-book-dialog.png)

### My Bookings

![My Bookings](docs/screenshots/05-my-bookings.png)

### Administrator Dashboard

![Admin Dashboard](docs/screenshots/06-admin.png)

### Create New Event

![Create Event](docs/screenshots/07-admin-new-event.png)

### Mobile Responsive View

![Mobile View](docs/screenshots/08-mobile-events.png)

---

## My AI Usage

AI was used as a development assistant throughout this assessment. My approach was to combine AI-assisted implementation with my own understanding of the requirements, development decisions and project review.

### AI Tools Used

**Claude Code**

Used as the primary coding assistant within Visual Studio Code for project planning, test creation, implementation, debugging, refactoring and documentation.

**ChatGPT**

Used to better understand the assessment requirements, review project documentation, clarify AI transparency requirements and prepare the final submission.

### My Contribution to the Project

My involvement included:

- Providing the original assessment document and establishing the project requirements.
- Reviewing and approving the proposed development plan and technology stack.
- Directing the development process according to the assessment requirements.
- Checking project progress during implementation.
- Reviewing the reported functionality and testing results.
- Reviewing and improving project documentation.
- Preparing the repository and required submission materials.
- Understanding the importance of maintaining authentic AI conversation history.

I used AI to support the technical implementation rather than claiming that every line of code was written manually by me.

### How I Used AI During Development

**Requirement Analysis and Planning**

I provided the assessment document to Claude Code and used its analysis to understand the required APIs, business rules, frontend features and development constraints.

I approved the proposed architecture and development approach before proceeding with implementation.

**Test-Driven Development**

Claude assisted in drafting failing tests based on the assessment requirements and implementing the corresponding functionality.

The test-first approach provided a structured way to evaluate the expected behaviour of authentication, event management, ticket booking and cancellation.

**Backend Development**

AI assisted with implementing REST APIs, authentication middleware, input validation, database repositories, business services and error handling.

**Frontend Development**

Claude assisted with building the React interface, responsive layouts, event filtering, booking dialogs, authentication screens and administrator dashboard.

**Debugging and Refactoring**

AI helped identify and address issues involving:

- React StrictMode and booking dialog behaviour.
- Tailwind CSS 4 compatibility.
- Time zone handling in sample event data.
- Duplicate monetary calculation logic.
- Missing edge-case test coverage.

**Documentation and Submission**

Claude assisted with preparing the initial README and test report. I used ChatGPT to review and improve the documentation and understand the final submission requirements.

### Impact of AI on My Development Workflow

AI helped reduce the time required for repetitive implementation tasks, project scaffolding and test preparation.

It also provided explanations of architectural decisions and helped identify edge cases that are important in a ticket booking application.

However, AI-generated code and passing tests alone do not guarantee that an application meets every requirement. Understanding the business rules, reviewing the implementation and checking actual application behaviour remain important responsibilities.

### Reflection on AI-Assisted Development

This assessment helped me understand how AI can be integrated into a structured software development workflow.

One important takeaway was that providing clear requirements and using tests as acceptance criteria can make AI-assisted development more reliable.

I also understood the importance of validating real application behaviour rather than relying entirely on automated test results. Issues involving UI behaviour, framework compatibility and time zones demonstrate why practical application testing is necessary.

For future projects, I would like to include more end-to-end browser tests and further strengthen my understanding of each implementation layer.

### AI Conversation History

The `prompts/` directory is used to maintain the original AI conversation history associated with this assessment.

[View AI Conversation History](prompts/)

The submission includes the original conversation exports or share links, with only permitted sensitive information redacted where necessary.

### AI Co-Authorship

AI assistance is acknowledged through co-authorship trailers in the Git commit history.

The original commit history is retained to provide transparency about the development process.

---

## Learning Outcomes

Through this assessment, I gained exposure to:

- Full-stack application development using TypeScript.
- REST API design and implementation.
- JWT authentication and role-based authorization.
- Relational database operations using SQLite.
- Test-Driven Development and automated testing.
- Database transactions and concurrent booking management.
- Input validation and centralized error handling.
- Responsive frontend development.
- Git-based development workflows.
- Responsible and transparent AI-assisted software development.

---

## Future Improvements

- Online payment integration.
- QR code-based event tickets.
- Email booking confirmations.
- Event recommendation system.
- Waiting lists for sold-out events.
- Advanced administrator analytics.
- End-to-end browser testing using Playwright.

---

## Acknowledgements

Developed as part of the **Incubyte TDD Kata Assessment**, with a focus on software craftsmanship, clean architecture, test-driven development, problem-solving and transparent AI-assisted development.
