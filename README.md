# Vyoma — Airline Ticket Booking Platform

A full-stack flight search, seat selection, and ticket booking platform built with **Next.js**, **Express.js**, **TypeScript**, and **PostgreSQL**.

## Features

- **Flight Search & Discovery:** Airport autocomplete, date-validated flight search, interactive route visualization (`d3-geo` / `react-simple-maps`), and popular routes.
- **Seat Selection & Concurrency Control:** Interactive seat map backed by PostgreSQL transactions and temporary `seat_locks`, with a background cleanup job (`seatLockCleanup.job.ts`) releasing expired holds.
- **Rolling Flight Data:** Automated background job (`flightRecycler.job.ts`) and dynamic seeding migrations keep upcoming flights available without manual resets.
- **Digital Tickets:** Booking confirmation with QR codes and downloadable PDF tickets (`pdfkit` on the backend, `jspdf` / `qrcode` on the frontend).
- **Security & Auth:** JWT authentication via HTTP-only cookies, `bcrypt` password hashing, password reset flow, Helmet headers, CORS allowlist, Joi validation, and rate limiting on auth routes.
- **Responsive UI & Theming:** Built with Next.js 16 (React 19) and Tailwind CSS 4, supporting dark and light themes.

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | Next.js 16, React 19, TypeScript, Tailwind CSS 4, Axios, `react-hook-form`, `d3-geo`, `react-simple-maps`, `jspdf`, `qrcode` |
| **Backend** | Node.js, Express 4, TypeScript, PostgreSQL (`pg`), JWT, `bcrypt`, Joi, Helmet, `express-rate-limit`, Nodemailer, PDFKit, QRCode, Winston |
| **Testing** | Jest, Supertest, `ts-jest`, `fast-check` (property-based tests) |

## Repository Structure

```text
.
├── backend/
│   ├── src/
│   │   ├── config/        # PostgreSQL pool, JWT, and env config
│   │   ├── controllers/   # Auth, flights, seats, bookings, payments, tickets
│   │   ├── jobs/          # Seat lock cleanup & flight recycler background jobs
│   │   ├── middleware/    # Auth, CSRF, validation, sanitization, rate limit, errors
│   │   ├── models/        # Data access layer
│   │   ├── routes/        # Express route definitions
│   │   ├── services/      # Core business logic & email/ticket services
│   │   └── utils/         # Crypto, logging, payment helper, QR, validators
│   ├── scripts/           # DB setup scripts and SQL/TS migrations + rollbacks
│   └── tests/             # Unit, integration, and property-based tests
├── frontend/
│   ├── app/               # Next.js App Router pages (search, booking, auth, tickets)
│   ├── components/        # Home, booking, seat map, ticket, layout, and UI components
│   ├── lib/               # API clients, auth/booking/seat-lock hooks, theme context
│   └── public/            # Vyoma SVG brand assets
└── .gitignore
```

## Database Schema

Core tables created by `backend/scripts/migrations/001_create_schema.sql`:

- `users`
- `flights`
- `seats`
- `seat_locks`
- `payments`
- `bookings`
- `sessions`

Password reset token support is added by `003_add_password_reset_tokens.sql`.

## Getting Started

### Prerequisites

- Node.js 18+ (20+ recommended)
- PostgreSQL 14+

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
```

Update `backend/.env` with your PostgreSQL credentials (`DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`), a strong `JWT_SECRET`, and (optionally) SMTP settings for email notifications.

Create your PostgreSQL database (for example, `airline_booking`), then run migrations and seed data:

```bash
npm run migrate:up
npm run seed
```

Start the API server:

```bash
npm run dev
```

The backend runs at `http://localhost:5000` (health check at `GET /health`).

### 2. Frontend Setup

In a second terminal:

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000` in your browser.

*(On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp`.)*

## API Overview

| Prefix | Endpoints |
| --- | --- |
| `/api/auth` | `POST /register`, `POST /login`, `GET /me`, `POST /logout`, `POST /request-reset`, `POST /reset-password` |
| `/api/flights` | `GET /airports/search`, `GET /search`, `GET /:id`, `GET /:id/seats` |
| `/api/seats` | `POST /lock`, `DELETE /lock/:lockId`, `GET /lock/:lockId/status` |
| `/api/bookings` | `POST /`, `GET /`, `GET /:id` |
| `/api/payments` | `POST /validate`, `GET /:transactionId` |
| `/api/tickets` | `GET /:bookingId`, `GET /:bookingId/download` |

## Testing

Copy `backend/.env.test.example` to `backend/.env.test`, ensure the test PostgreSQL database exists, and run:

```bash
cd backend
npm test
npm run test:properties
```

## Notes

- Payment validation in this repository is simulated for development and testing; configure a real payment provider before production use.
- Email delivery requires valid SMTP credentials in `backend/.env`.
