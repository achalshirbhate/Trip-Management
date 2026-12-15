# WanderWay — Travel Planning & Booking System

A full-stack travel planning, booking, and administration platform built with React, Node.js/Express, and MongoDB. Users can discover destinations, plan trips with day-wise itineraries and budget tracking, book hotels and transportation with simulated demo checkout, receive in-app notifications, and manage their profiles. Administrators oversee content, user accounts, bookings, and platform revenue analytics.

---

## Features

- **Authentication & RBAC (Phase 1)** — User registration and login with `bcryptjs` password hashing, 7-day JWTs, route protection (`protect`), and role-based admin access (`adminOnly`).
- **Destinations & Hotels (Phase 2)** — Public search and filtering by query, cost range, activity, destination, star rating, and dates; admin CRUD with cascade deletion of linked hotels and transportation.
- **Transportation (Phase 3)** — Search flights, trains, and buses by origin, destination, departure date, type, and price range with sorting and pagination; admin CRUD.
- **Trip Planning & Itineraries (Phase 4)** — Create, edit, and delete trips with date/traveler/budget validation; build day-wise itineraries with activities sorted ascending by day and time; live trip budget tracker.
- **Booking & Demo Payment Simulation (Phase 5)** — Create hotel, transportation, and trip-linked bookings with backend price calculation, duplicate overlap prevention, `upcoming`/`previous` categorization, and future-dated cancellation. Clearly labelled **Demo Payment Simulation** (`pending`, `confirmed`, `failed` + retry) that never stores raw card numbers, CVV, or expiry.
- **User Profile, Saved Destinations & Notifications (Phase 6)** — Profile management (`fullName`, `email`, `phone`), secure password change, saved destinations wishlist, and event-driven notifications (`booking_confirmed`, `booking_cancelled`, `payment_failed`) with unread badges, mark-read, mark-all-read, and delete.
- **Admin Dashboard & Analytics (Phase 7)** — Live MongoDB aggregations (users, active/inactive breakdown, destinations, hotels, transportation, trips, booking/payment summaries, deduplicated non-cancelled paid revenue, recent bookings, and recent registrations), user search/filtering/activation toggle (with self-deactivation protection), and booking search/filtering/detail/status management.

---

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 8, Tailwind CSS v4, React Router v7, Axios, React Hook Form, React Toastify, Lucide React |
| Backend | Node.js, Express 5, MongoDB, Mongoose 8 |
| Auth & Security | JWT (`jsonwebtoken`, 7-day expiry), `bcryptjs` (salt rounds 12) |
| Testing | Jest 30, Supertest, `fast-check` (property-based testing), MongoDB integration |

---

## System Architecture

```
┌───────────────────────────┐        HTTP / JSON (/api/*)        ┌──────────────────────────┐
│   React SPA (Vite :5175)  │ ─────────────────────────────────► │ Express API (:5001)      │
│  - AuthContext + Axios    │                                    │  - protect / adminOnly   │
│  - Protected/Admin Routes │ ◄───────────────────────────────── │  - Controllers & Models  │
└───────────────────────────┘                                    └────────────┬─────────────┘
                                                                              │ Mongoose ODM
                                                                              ▼
                                                                 ┌──────────────────────────┐
                                                                 │ MongoDB (Local / Atlas)  │
                                                                 └──────────────────────────┘
```

---

## Folder Structure

```
sd-project/
├── .env.example
├── README.md
├── .kiro/specs/travel-planning-booking/   # Requirements, design, and tasks specs
├── client/                                # React + Vite frontend
│   ├── src/
│   │   ├── api/                           # Axios client & endpoint wrappers
│   │   ├── components/                    # Navbar, Footer, AdminLayout, ProtectedRoute
│   │   ├── context/                       # AuthContext (JWT, user, unread notifications)
│   │   ├── pages/
│   │   │   ├── Admin/                     # AdminDashboard, AdminUsers, AdminBookings, CRUD pages
│   │   │   ├── Auth/                      # Login, Register
│   │   │   ├── Bookings/                  # HotelsPage, TransportationPage, MyBookings
│   │   │   ├── Dashboard/                 # User Dashboard
│   │   │   ├── Destinations/              # Explore, DestinationDetail
│   │   │   ├── Home/                      # Public landing page
│   │   │   ├── Itinerary/                 # ItineraryPage
│   │   │   ├── Payment/                   # BookingSummary, BookingConfirmation
│   │   │   ├── Profile/                   # Profile, Notifications
│   │   │   └── Trips/                     # Trips, CreateTrip, TripDetail
│   │   └── utils/                         # budgetCalculator, mockData (Home showcase)
└── server/                                # Express REST API
    ├── server.js                          # Express app entry point
    ├── jest.setup.js
    ├── __tests__/                         # Jest + Supertest + fast-check suites
    └── src/
        ├── config/db.js                   # MongoDB connection
        ├── controllers/                   # Auth, Destination, Hotel, Transport, Trip, Itinerary, Booking, Payment, User, Notification, Admin
        ├── middleware/                    # protect, adminOnly, errorHandler
        ├── models/                        # Mongoose schemas (9 collections)
        ├── routes/                        # Express routers
        └── utils/                         # validators, jwtHelper, idGenerator, notificationHelper, seed scripts
```

---

## Prerequisites

- **Node.js** 18+ (verified on Node v24)
- **npm** 9+
- **MongoDB** (local MongoDB instance on `27017` or MongoDB Atlas URI)

---

## MongoDB & Environment Variable Setup

1. Ensure MongoDB is running locally (e.g., `mongodb://localhost:27017/travel-booking`) or prepare your MongoDB Atlas connection string.
2. Copy `server/.env.example` to `server/.env` and configure the values:

```env
MONGO_URI=mongodb://localhost:27017/travel-booking
JWT_SECRET=replace_with_a_long_random_secret
PORT=5001
CLIENT_ORIGIN=http://localhost:5175
```

> **Security note:** Never commit `.env` files or production secrets to version control. Both `.env` and `**/.env` are excluded in `.gitignore`.

---

## Installation & Startup

### 1. Backend Setup

```bash
cd server
npm install
# Optional: seed local demo accounts (user@demo.com and admin@demo.com)
node src/utils/seed.js
# Optional: seed sample international destinations and hotels
node src/utils/seedDestinations.js
# Optional: seed realistic Indian destinations, 20+ hotels, and 25+ transportation options (idempotent)
node src/utils/seedIndianTravelData.js
npm run dev
```

The API server runs on `http://localhost:5001` (health check: `GET /api/health`).

### 2. Frontend Setup

```bash
cd client
npm install
npm run dev
```

The Vite dev server runs on `http://localhost:5175` and proxies `/api` requests to `http://localhost:5001`.

### 3. Production Build (Frontend)

```bash
cd client
npm run build
```

---

## API Overview

| Module | Base Path | Auth | Key Endpoints |
|---|---|---|---|
| Health | `/api/health` | Public | `GET /` |
| Auth | `/api/auth` | Public / User | `POST /register`, `POST /login`, `GET /me`, `POST /logout` |
| Destinations | `/api/destinations` | Public / Admin | `GET /`, `GET /search`, `GET /:id`, `POST /`, `PUT /:id`, `DELETE /:id` |
| Hotels | `/api/hotels` | Public / Admin | `GET /`, `GET /search`, `GET /destination/:destinationId`, `GET /:id`, `POST /`, `PUT /:id`, `DELETE /:id` |
| Transportation | `/api/transportation` | Public / Admin | `GET /`, `GET /search`, `GET /:id`, `POST /`, `PUT /:id`, `DELETE /:id` |
| Trips | `/api/trips` | User | `GET /`, `GET /:id`, `POST /`, `PUT /:id`, `DELETE /:id` |
| Itineraries | `/api/itineraries` | User | `POST /`, `GET /:tripId`, `POST /:tripId/activities`, `PUT /activities/:id`, `DELETE /activities/:id` |
| Bookings | `/api/bookings` | User | `POST /`, `GET /`, `GET /:id`, `PUT /:id`, `PATCH /:id/cancel` |
| Payments | `/api/payments` | User | `POST /create`, `POST /verify`, `GET /:id`, `GET /booking/:bookingId`, `POST /` |
| Users | `/api/users` | User | `GET /profile`, `PUT /profile`, `PATCH /change-password`, `GET/POST/DELETE /saved-destinations` |
| Notifications | `/api/notifications` | User | `GET /`, `GET /:id`, `PATCH /:id/read`, `PATCH /read-all`, `DELETE /:id` |
| Admin | `/api/admin` | Admin | `GET /analytics`, `GET/PUT /users`, `PATCH /users/:id/status`, `GET /bookings`, `GET /bookings/:id`, `PUT /bookings/:id/status` |

---

## Running Tests & Linting

### Backend Integration & Property Tests

```bash
cd server
npm test
```

Test suites (`server/__tests__/`): `auth.test.js`, `validators.test.js`, `destinations.test.js`, `hotels.test.js`, `transportation.test.js`, `trips.test.js`, `itinerary.test.js`, `bookings.test.js`, `payment.test.js`, `profile.test.js`, `notifications.test.js`, `admin.test.js`.

### Frontend Lint

```bash
cd client
npm run lint
```

---

## Demo Payment Simulation

WanderWay uses a **Demo Payment Simulation (Sandbox Mode)** as specified in the SRS:
- No real financial gateway or charges are processed.
- `BookingSummary.jsx` collects demo card inputs for UI completeness, validates them client-side, and sends only `bookingId`, `cardHolderName`, and `cardLastFour` to `POST /api/payments/create`.
- Raw card numbers, CVV, and expiry dates are **never** stored in MongoDB (`Payment.js`).
- `POST /api/payments/verify` verifies the payment on the backend using the MongoDB `Booking.totalPrice` (ignoring any client-supplied totals or status overrides).
- Use the **"Simulate declined payment"** checkbox or a demo card ending in `0000` to test failed payment handling and retries.

---

## Local Development Demo Credentials

If you ran `node server/src/utils/seed.js` in a local development environment, the following demo accounts are available on the Login page:
- **Standard User:** `user@demo.com` / `password123`
- **Administrator:** `admin@demo.com` / `admin123`

*(Change or remove seeded demo accounts before deploying to any shared or production environment.)*
