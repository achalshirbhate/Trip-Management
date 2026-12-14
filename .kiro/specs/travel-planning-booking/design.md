# Design Document: Travel Planning & Booking System

## Overview

The Travel Planning & Booking System is a full-stack web application enabling users to discover destinations, plan trips, search and book transportation and hotels, build day-wise itineraries, track budgets, and manage reservations from a single interface. Administrators manage all platform content and monitor analytics from a dedicated dashboard.

**Technology stack:**
- **Frontend:** React.js (Vite), Tailwind CSS, React Router v6, Axios, React Toastify, Lucide React, React Hook Form
- **Backend:** Node.js, Express.js (REST API)
- **Database:** MongoDB with Mongoose ODM
- **Authentication:** JWT (jsonwebtoken) + bcryptjs
- **State Management:** React Context API (or Zustand for heavier state)
- **Property-Based Testing:** fast-check (JavaScript/TypeScript)

---

## Architecture

The system follows a client-server architecture with a clear separation between the React SPA and the Express REST API.

```mermaid
graph TD
    Browser["React SPA (Vite)"]
    API["Express.js REST API"]
    DB["MongoDB Atlas / Local"]
    Auth["Auth Middleware (JWT)"]

    Browser -->|HTTP/JSON| API
    API --> Auth
    API --> DB
    Auth --> API
```

### High-Level Request Flow

```mermaid
sequenceDiagram
    participant C as React Client
    participant M as Auth Middleware
    participant R as Route Handler
    participant DB as MongoDB

    C->>R: POST /api/auth/login
    R->>DB: Find user by email
    DB-->>R: User document
    R-->>C: { token, user }

    C->>M: GET /api/trips (Authorization: Bearer <token>)
    M->>M: Verify JWT
    M->>R: req.user set
    R->>DB: Find trips by userId
    DB-->>R: Trip[]
    R-->>C: { trips }
```

### Directory Structure

```
sd-project/
├── client/                        # React SPA
│   ├── src/
│   │   ├── api/                   # Axios instance + API call functions
│   │   ├── components/            # Shared UI components
│   │   ├── context/               # Auth context, Notification context
│   │   ├── hooks/                 # Custom React hooks
│   │   ├── pages/                 # Route-level page components
│   │   │   ├── Home/
│   │   │   ├── Auth/              # Login, Register
│   │   │   ├── Destinations/      # Explore, Destination Detail
│   │   │   ├── Trips/             # Trip List, Trip Detail, Create Trip
│   │   │   ├── Bookings/          # Transportation, Hotel, My Bookings
│   │   │   ├── Itinerary/
│   │   │   ├── Payment/           # Booking Summary, Confirmation
│   │   │   ├── Profile/
│   │   │   ├── Dashboard/         # User Dashboard
│   │   │   └── Admin/             # Admin Dashboard pages
│   │   ├── utils/                 # Validators, budget calculator, formatters
│   │   └── App.jsx
│
├── server/                        # Express API
│   ├── src/
│   │   ├── config/                # DB connection, env config
│   │   ├── middleware/            # authMiddleware, adminMiddleware, errorHandler
│   │   ├── models/                # Mongoose schemas
│   │   ├── routes/                # Express routers
│   │   ├── controllers/           # Route handler logic
│   │   ├── services/              # Business logic (Auth, Booking, Search, Budget)
│   │   └── utils/                 # JWT helpers, bcrypt helpers, validators
│   └── server.js
│
└── .kiro/specs/travel-planning-booking/
```

---

## Components and Interfaces

### Backend REST API Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /api/auth/register | None | Register new user |
| POST | /api/auth/login | None | Login, returns JWT |
| GET | /api/destinations | None | List/search destinations |
| GET | /api/destinations/:id | None | Single destination |
| POST | /api/destinations | Admin | Create destination |
| PUT | /api/destinations/:id | Admin | Update destination |
| DELETE | /api/destinations/:id | Admin | Delete destination (cascade) |
| GET | /api/trips | User | List user's trips |
| POST | /api/trips | User | Create trip |
| GET | /api/trips/:id | User | Single trip |
| PUT | /api/trips/:id | User | Edit trip |
| DELETE | /api/trips/:id | User | Delete trip |
| GET | /api/transportation | None | Search transportation |
| POST | /api/transportation | Admin | Create transportation |
| PUT | /api/transportation/:id | Admin | Update transportation |
| DELETE | /api/transportation/:id | Admin | Delete transportation |
| GET | /api/hotels | None | Search hotels |
| POST | /api/hotels | Admin | Create hotel |
| PUT | /api/hotels/:id | Admin | Update hotel |
| DELETE | /api/hotels/:id | Admin | Delete hotel |
| GET | /api/bookings | User | List user's bookings |
| POST | /api/bookings | User | Create booking |
| PUT | /api/bookings/:id/cancel | User | Cancel booking |
| POST | /api/payments | User | Simulate payment |
| GET | /api/itineraries/:tripId | User | Get itinerary for trip |
| POST | /api/itineraries/:tripId/activities | User | Add activity |
| PUT | /api/itineraries/activities/:id | User | Edit activity |
| DELETE | /api/itineraries/activities/:id | User | Delete activity |
| GET | /api/users/profile | User | Get own profile |
| PUT | /api/users/profile | User | Update profile |
| PUT | /api/users/password | User | Change password |
| GET | /api/notifications | User | List notifications |
| PUT | /api/notifications/:id/read | User | Mark notification read |
| GET | /api/admin/users | Admin | List all users |
| PUT | /api/admin/users/:id/status | Admin | Activate/deactivate user |
| GET | /api/admin/bookings | Admin | List all bookings |
| PUT | /api/admin/bookings/:id/status | Admin | Update booking status |
| GET | /api/admin/analytics | Admin | Platform analytics |

### Auth Middleware Interface

```js
// server/src/middleware/authMiddleware.js
function protect(req, res, next)       // Verifies JWT, sets req.user, returns 401 if invalid
function adminOnly(req, res, next)     // Checks req.user.role === 'admin', returns 403 if not
```

### Frontend API Layer

```js
// client/src/api/index.js
const api = axios.create({ baseURL: '/api' });
// Request interceptor: attach Bearer token from localStorage
// Response interceptor: redirect to login on 401
```

### Budget Calculator Interface

```js
// client/src/utils/budgetCalculator.js
function aggregateBookingCosts(bookings: Booking[]): number
function computeBudgetStatus(total: number, budget: number): {
  remaining: number,
  isOverBudget: boolean,
  warningThreshold: boolean
}
```

### Validation Utilities

```js
// server/src/utils/validators.js
function isValidEmail(email: string): boolean
function isValidPassword(password: string): boolean   // length >= 8
function isValidPhone(phone: string): boolean         // digits only, 7-15 chars
function isDateInPast(date: Date): boolean
function isReturnAfterDeparture(departure: Date, returnDate: Date): boolean
```

---

## Data Models

### User

```js
{
  _id: ObjectId,
  fullName: String (required),
  email: String (required, unique, lowercase),
  phone: String (required),                // digits only, 7-15 chars
  passwordHash: String (required),
  role: String (enum: ['user', 'admin'], default: 'user'),
  isActive: Boolean (default: true),
  savedDestinations: [ObjectId],           // ref: Destination
  createdAt: Date,
  updatedAt: Date
}
```

### Destination

```js
{
  _id: ObjectId,
  name: String (required),
  description: String (required),
  images: [String],                        // URLs
  estimatedCost: Number (required),
  attractions: [String],
  activities: [String],
  isActive: Boolean (default: true),
  createdAt: Date,
  updatedAt: Date
}
```

### Trip

```js
{
  _id: ObjectId,
  userId: ObjectId (ref: User, required),
  destinationId: ObjectId (ref: Destination, required),
  departureDate: Date (required),
  returnDate: Date (required),
  travelers: Number (required, min: 1),
  budget: Number (required),
  status: String (enum: ['planned', 'completed', 'cancelled'], default: 'planned'),
  createdAt: Date,
  updatedAt: Date
}
```

### Itinerary

```js
{
  _id: ObjectId,
  tripId: ObjectId (ref: Trip, required),
  activities: [
    {
      _id: ObjectId,
      day: Number (required, min: 1),
      startTime: String (required),         // "HH:MM" format
      title: String (required),
      description: String (optional)
    }
  ],
  createdAt: Date,
  updatedAt: Date
}
```

### Hotel

```js
{
  _id: ObjectId,
  name: String (required),
  destinationId: ObjectId (ref: Destination, required),
  images: [String],
  starRating: Number (min: 1, max: 5),
  pricePerNight: Number (required),
  facilities: [String],
  createdAt: Date,
  updatedAt: Date
}
```

### Transportation

```js
{
  _id: ObjectId,
  type: String (enum: ['flight', 'train', 'bus'], required),
  carrierName: String (required),
  origin: String (required),
  destination: String (required),
  departureTime: Date (required),
  arrivalTime: Date (required),
  pricePerPerson: Number (required),
  createdAt: Date,
  updatedAt: Date
}
```

### Booking

```js
{
  _id: ObjectId,
  userId: ObjectId (ref: User, required),
  bookingType: String (enum: ['hotel', 'transportation'], required),
  referenceId: ObjectId (required),        // ref to Hotel or Transportation
  tripId: ObjectId (ref: Trip, optional),
  travelers: Number,
  checkInDate: Date (for hotel),
  checkOutDate: Date (for hotel),
  travelDate: Date (for transportation),
  totalPrice: Number (required),
  status: String (enum: ['pending', 'paid', 'cancelled'], default: 'pending'),
  cancelledAt: Date (optional),
  createdAt: Date,
  updatedAt: Date
}
```

### Payment

```js
{
  _id: ObjectId,
  bookingId: ObjectId (ref: Booking, required),
  userId: ObjectId (ref: User, required),
  confirmationNumber: String (required),   // generated UUID/nanoid
  amount: Number (required),
  status: String (enum: ['confirmed'], default: 'confirmed'),
  cardHolderName: String (optional),       // display only, never raw card number
  createdAt: Date
}
```

### Notification

```js
{
  _id: ObjectId,
  userId: ObjectId (ref: User, required),
  message: String (required),
  type: String (enum: ['booking_confirmed', 'booking_cancelled']),
  bookingId: ObjectId (ref: Booking, optional),
  isRead: Boolean (default: false),
  createdAt: Date
}
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

The property-based testing library used is **fast-check** (JavaScript). Each property test runs a minimum of **100 iterations**.

---

### Property 1: Registration rejects incomplete payloads

*For any* registration payload missing one or more of the required fields (fullName, email, phone, password), the Auth_Service SHALL reject the request and the response SHALL identify the missing fields.

**Validates: Requirements 1.1**

---

### Property 2: Email format validation is exhaustive

*For any* string, the email validator SHALL accept it if and only if it matches a standard email format (contains exactly one `@`, has a local part and a domain with at least one dot).

**Validates: Requirements 1.2**

---

### Property 3: Password length gate

*For any* string of length less than 8, the password validator SHALL reject it; *for any* string of length 8 or more, the validator SHALL accept it.

**Validates: Requirements 1.3**

---

### Property 4: Phone number validation is consistent

*For any* string containing only digit characters with length between 7 and 15 inclusive, the phone validator SHALL accept it; *for any* string containing non-digit characters or whose length is outside [7, 15], the validator SHALL reject it.

**Validates: Requirements 1.4, 11.3**

---

### Property 5: Password stored as hash, never plaintext

*For any* successfully registered user, the value stored in the `passwordHash` field SHALL NOT equal the plaintext password used during registration, and SHALL be verifiable using bcrypt.compare.

**Validates: Requirements 1.5, 11.7**

---

### Property 6: Duplicate email registration is rejected

*For any* email address already associated with a registered User, a subsequent registration request using the same email SHALL be rejected with an error indicating the email is already in use.

**Validates: Requirements 1.6**

---

### Property 7: Successful registration returns JWT and profile

*For any* valid, unique registration payload, the response SHALL contain a JWT token and the User's profile data (fullName, email, phone, role).

**Validates: Requirements 1.8**

---

### Property 8: Login with correct credentials returns valid JWT

*For any* registered User, logging in with the correct email and password SHALL return a JWT whose decoded payload contains the User's ID and role, with an expiry approximately 7 days from issuance.

**Validates: Requirements 2.2, 2.3**

---

### Property 9: Login with wrong credentials returns generic error

*For any* login attempt using either an unregistered email or the wrong password for a registered email, the response SHALL return an authentication failure without specifying which field is incorrect.

**Validates: Requirements 2.4**

---

### Property 10: Protected routes require valid JWT

*For any* authenticated API route, a request made without a valid JWT SHALL receive exactly a 401 Unauthorized response; a request made with a valid JWT SHALL be processed normally.

**Validates: Requirements 2.6, 2.7**

---

### Property 11: Destination search returns only matching results

*For any* search query string, every Destination returned by the Search_Service SHALL contain the query string in its name or description (case-insensitive); *for any* cost range filter, every returned Destination's estimatedCost SHALL fall within that range; *for any* activity filter, every returned Destination SHALL include that activity.

**Validates: Requirements 3.3, 3.4, 3.5**

---

### Property 12: Destination display includes all required fields

*For any* Destination record, the API response SHALL include name, representative image URL, description, estimatedCost, attractions, and activities.

**Validates: Requirements 3.2**

---

### Property 13: Trip creation round-trip

*For any* valid trip creation payload (non-past departure date, return after departure, travelers >= 1), the stored Trip document SHALL contain exactly the submitted destination, departure date, return date, traveler count, and budget; retrieving the trip by ID SHALL return an equivalent document.

**Validates: Requirements 4.1**

---

### Property 14: Trip date and traveler validation

*For any* departure date in the past, the System SHALL reject trip creation; *for any* (departure, return) date pair where return <= departure, the System SHALL reject creation; *for any* traveler count less than 1, the System SHALL reject creation.

**Validates: Requirements 4.2, 4.3, 4.4**

---

### Property 15: User trips list completeness

*For any* user with N trips, the GET /api/trips endpoint SHALL return exactly those N trips and no trips belonging to other users.

**Validates: Requirements 4.6**

---

### Property 16: Trip edit and delete round-trip

*For any* existing trip, editing its dates, traveler count, or budget SHALL persist exactly the submitted values; deleting the trip SHALL result in it no longer appearing in the user's trips list.

**Validates: Requirements 4.7, 4.8**

---

### Property 17: Transportation search returns only matching records

*For any* search by origin, destination, and departure date, every Transportation record returned SHALL match all three criteria exactly.

**Validates: Requirements 5.2**

---

### Property 18: Transportation total price calculation

*For any* per-person price P and traveler count N (including N=0 and P=0), the Booking_Service SHALL calculate the total price as exactly P × N.

**Validates: Requirements 5.5**

---

### Property 19: Hotel search returns only available hotels for destination and dates

*For any* hotel search by destination and date range, every Hotel returned SHALL be associated with that destination.

**Validates: Requirements 6.2**

---

### Property 20: Hotel total price calculation

*For any* nightly rate R and check-in/check-out date pair, the Booking_Service SHALL calculate the total price as exactly R × (number of nights between check-in and check-out).

**Validates: Requirements 6.5**

---

### Property 21: Booking creation round-trip

*For any* valid transportation or hotel selection with a confirmed booking, the stored Booking document SHALL reference the correct user, the correct transportation or hotel, the calculated total price, and have status "pending" (or "paid" after payment).

**Validates: Requirements 5.4, 6.4**

---

### Property 22: Itinerary activities stored and ordered correctly

*For any* itinerary with a set of activities added in arbitrary insertion order, retrieving the itinerary SHALL return activities sorted by ascending day number; each activity SHALL contain exactly the submitted day, startTime, title, and description.

**Validates: Requirements 7.2, 7.3**

---

### Property 23: Activity edit and delete round-trip

*For any* activity in an itinerary, editing its fields SHALL persist exactly the submitted values; deleting it SHALL remove it from the itinerary.

**Validates: Requirements 7.4, 7.5**

---

### Property 24: Budget aggregation invariant

*For any* trip with a set of bookings B₁…Bₙ, the Budget_Calculator SHALL return a total equal to the arithmetic sum of all Bᵢ.totalPrice values.

**Validates: Requirements 8.1**

---

### Property 25: Budget status correctness

*For any* (total spend T, target budget B) pair: if T >= B (including T=0, B=0), the Budget_Calculator SHALL signal a warning; if T < B, the Budget_Calculator SHALL return remaining = B − T.

**Validates: Requirements 8.3, 8.4**

---

### Property 26: Payment record integrity

*For any* confirmed payment submission, the stored Payment document SHALL contain a generated confirmation number, the booking total as amount, and status "confirmed"; the raw card number SHALL NOT appear anywhere in the Payment document.

**Validates: Requirements 9.2, 9.3**

---

### Property 27: Booking status set to "paid" after payment

*For any* booking for which a payment has been simulated, the Booking document's payment status SHALL be "paid" and SHALL remain "paid" regardless of subsequent read operations.

**Validates: Requirements 9.4, 9.5**

---

### Property 28: Bookings list completeness and categorization

*For any* user, GET /api/bookings SHALL return all bookings belonging to that user and no bookings belonging to other users; *for any* booking whose travel date is in the future, it SHALL be categorized "Upcoming"; *for any* booking whose travel date is in the past, it SHALL be categorized "Previous".

**Validates: Requirements 10.1, 10.2**

---

### Property 29: Booking cancellation rules

*For any* upcoming booking (travel date in the future), cancellation SHALL update status to "cancelled" and record a cancellation timestamp; *for any* booking whose travel date has already passed, a cancellation attempt SHALL return an error.

**Validates: Requirements 10.4, 10.5, 10.6**

---

### Property 30: Profile data persistence

*For any* authenticated user, the GET /api/users/profile endpoint SHALL always return the user's current fullName, email, and phone; *for any* valid profile update (name + phone), the subsequent GET SHALL reflect the updated values.

**Validates: Requirements 11.1, 11.2**

---

### Property 31: Password change correctness

*For any* password change request where the current password matches and the new password equals the confirmation, the new password SHALL be stored as a bcrypt hash and login with the new password SHALL succeed; *for any* request where new password ≠ confirmation, the System SHALL return an error before persisting.

**Validates: Requirements 11.5, 11.8**

---

### Property 32: Dashboard counts match data

*For any* user, the User_Dashboard counts for trips, upcoming bookings, and saved destinations SHALL equal the actual counts in the database for that user.

**Validates: Requirements 12.2, 12.3, 12.4**

---

### Property 33: Notifications created on booking events

*For any* booking confirmation or cancellation, a Notification SHALL be created for the booking's user; after the notification is displayed, its isRead field SHALL be set to true.

**Validates: Requirements 13.1, 13.2, 13.4**

---

### Property 34: Admin access control

*For any* request to an admin-only route made by a user whose role is not "admin", the System SHALL return exactly a 403 Forbidden response.

**Validates: Requirements 14.1**

---

### Property 35: Admin CRUD round-trip for content entities

*For any* create, update, or delete operation performed by an admin on a Destination, Hotel, or Transportation record, the subsequent read of that entity SHALL reflect the change exactly.

**Validates: Requirements 14.3, 14.4, 14.5**

---

### Property 36: Cascade delete on destination removal

*For any* destination deletion, all Hotel records with destinationId matching that destination and all Transportation records exclusively linked to that destination SHALL also be removed from the database.

**Validates: Requirements 14.8**

---

### Property 37: Admin analytics counts reflect database state

*For any* state of the database, the analytics endpoint SHALL return counts for users, bookings, destinations, and revenue that equal the sums computed from the respective collections.

**Validates: Requirements 14.2**

---

## Error Handling

### Backend Strategy

All Express route handlers are wrapped in try/catch blocks or use an async error wrapper. A centralized error handler middleware formats all error responses as:

```json
{ "success": false, "message": "Human-readable description", "fields": ["field1", "field2"] }
```

| Scenario | HTTP Status |
|----------|-------------|
| Validation failure (missing/invalid fields) | 400 Bad Request |
| Unauthenticated request | 401 Unauthorized |
| Insufficient role (non-admin on admin route) | 403 Forbidden |
| Resource not found | 404 Not Found |
| Duplicate key (e.g., email) | 409 Conflict |
| Internal server error | 500 Internal Server Error |

### Frontend Strategy

- Axios response interceptor catches 401 responses globally and redirects to the login page, clearing the stored JWT.
- Form-level validation errors (from API 400 responses) are displayed inline next to the offending field using React Hook Form's error state.
- Toast notifications (React Toastify) are used for success confirmations and non-form errors (e.g., booking cancellation success/failure).
- Cancelled bookings and past-booking cancellation attempts display error toasts without navigating away.

### Authentication Errors

- Login with bad credentials: returns a single generic message ("Invalid email or password") without indicating which field is wrong.
- Expired JWT: the middleware returns 401 with message "Token expired". The frontend interceptor clears storage and redirects to login.

### Payment

- Payment simulation never fails due to card data (no real validation performed). The only failure path is if the backend booking record cannot be updated (500).

---

## Testing Strategy

### Dual Testing Approach

Both unit/example-based tests and property-based tests are used for comprehensive coverage.

**Unit / example-based tests** cover:
- Specific API response shapes (e.g., login returns `{ token, user }`)
- UI page rendering (Home page sections present, Booking Summary page content)
- Navigation flows (home search → explore page pre-populated)
- Edge cases already defined per requirement (no-results messages, error messages)

**Property-based tests** cover the 37 correctness properties defined above, using **fast-check** with a minimum of **100 iterations** per property.

### Test Configuration

**Backend tests** use Jest + Supertest + fast-check with an in-memory MongoDB instance (mongodb-memory-server).

**Frontend tests** use Vitest + React Testing Library + fast-check for logic utilities (validators, budgetCalculator).

### Property Test Tagging

Each property test MUST be tagged with a comment in this format:

```js
// Feature: travel-planning-booking, Property N: <property title>
```

### Test File Organization

```
server/
  __tests__/
    auth.test.js           // Properties 1–10
    destinations.test.js   // Properties 11–12
    trips.test.js          // Properties 13–16
    transportation.test.js // Properties 17–18
    hotels.test.js         // Properties 19–20
    bookings.test.js       // Properties 21, 28–29
    itinerary.test.js      // Properties 22–23
    budget.test.js         // Properties 24–25
    payment.test.js        // Properties 26–27
    profile.test.js        // Properties 30–31
    dashboard.test.js      // Property 32
    notifications.test.js  // Property 33
    admin.test.js          // Properties 34–37

client/
  src/utils/__tests__/
    budgetCalculator.test.js
    validators.test.js
```

### Coverage Goals

- All 37 correctness properties covered by property-based tests
- All example-based acceptance criteria (UI, navigation, page rendering) covered by unit tests
- Happy-path integration smoke test for each major flow (register → login → create trip → book → pay)
