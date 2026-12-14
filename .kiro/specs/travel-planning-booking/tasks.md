# Implementation Plan: Travel Planning & Booking System

## Overview

Implement the full-stack Travel Planning & Booking System incrementally, starting with project scaffolding and authentication, then building the backend services and data models, followed by the frontend pages and business logic, and finally wiring everything together. Each step produces working, testable code before the next begins.

---

## Tasks

- [x] 1. Project scaffolding and configuration
  - Initialize the `client/` directory with Vite + React and install dependencies: react-router-dom, axios, react-toastify, lucide-react, react-hook-form, tailwindcss, fast-check (devDep)
  - Initialize the `server/` directory with npm, install dependencies: express, mongoose, jsonwebtoken, bcryptjs, dotenv, cors, nanoid; devDeps: jest, supertest, mongodb-memory-server, fast-check
  - Create `.env` file template with `MONGO_URI`, `JWT_SECRET`, `PORT`
  - Configure Tailwind CSS with the white-and-light-blue theme tokens
  - Set up `server/server.js` with Express app, CORS, JSON middleware, and DB connection
  - _Requirements: 15.3, 15.4_

- [x] 2. Database models
  - [x] 2.1 Create Mongoose models: User, Destination, Trip, Itinerary, Hotel, Transportation, Booking, Payment, Notification
    - Implement all fields, types, enums, defaults, and indexes (email unique index on User) exactly as defined in the Data Models section of the design
    - _Requirements: 1.1–1.8, 4.1, 5.4, 6.4, 7.2, 9.2, 10.5, 13.1_

- [x] 3. Authentication — backend
  - [x] 3.1 Implement validation utilities in `server/src/utils/validators.js`
    - `isValidEmail`, `isValidPassword` (length >= 8), `isValidPhone` (digits only, 7–15 chars), `isDateInPast`, `isReturnAfterDeparture`
    - _Requirements: 1.2, 1.3, 1.4, 4.2, 4.3_
  - [ ]* 3.2 Write property tests for validation utilities
    - **Property 2: Email format validation is exhaustive**
    - **Property 3: Password length gate**
    - **Property 4: Phone number validation is consistent**
    - **Validates: Requirements 1.2, 1.3, 1.4, 11.3**
  - [x] 3.3 Implement JWT helpers (`signToken`, `verifyToken`) in `server/src/utils/jwtHelper.js`
    - `signToken(userId, role)` → JWT with 7-day expiry
    - `verifyToken(token)` → decoded payload or throws
    - _Requirements: 2.3_
  - [x] 3.4 Implement `authMiddleware.js` (`protect`) and `adminMiddleware.js` (`adminOnly`)
    - `protect`: verify Bearer token, set `req.user`, return 401 if missing/invalid
    - `adminOnly`: check `req.user.role === 'admin'`, return 403 otherwise
    - _Requirements: 2.6, 2.7, 14.1_
  - [ ]* 3.5 Write property tests for auth middleware
    - **Property 10: Protected routes require valid JWT**
    - **Property 34: Admin access control**
    - **Validates: Requirements 2.6, 2.7, 14.1**
  - [x] 3.6 Implement `AuthController` with `register` and `login` handlers
    - `register`: validate fields (1.1–1.4), check for duplicate email (1.6), hash password with bcrypt, persist User, return JWT + profile (1.8)
    - `login`: find user by email, compare bcrypt hash, issue JWT (2.2–2.4)
    - _Requirements: 1.1–1.8, 2.1–2.4_
  - [ ]* 3.7 Write property tests for registration and login
    - **Property 1: Registration rejects incomplete payloads**
    - **Property 5: Password stored as hash, never plaintext**
    - **Property 6: Duplicate email registration is rejected**
    - **Property 7: Successful registration returns JWT and profile**
    - **Property 8: Login with correct credentials returns valid JWT**
    - **Property 9: Login with wrong credentials returns generic error**
    - **Validates: Requirements 1.1, 1.5, 1.6, 1.8, 2.2, 2.3, 2.4**
  - [x] 3.8 Mount `/api/auth` router in `server.js`

- [x] 4. Checkpoint — Auth backend
  - Ensure all tests pass, ask the user if questions arise.

- [x] 5. Destination and Search — backend
  - [x] 5.1 Implement `DestinationController` with CRUD handlers (create, getAll, getById, update, delete)
    - `getAll` accepts query params: `q` (name/description search, case-insensitive), `minCost`, `maxCost`, `activity`
    - `delete` triggers cascade: remove all Hotels and Transportation with that destinationId
    - _Requirements: 3.1–3.6, 14.3, 14.8_
  - [ ]* 5.2 Write property tests for destination search and admin CRUD
    - **Property 11: Destination search returns only matching results**
    - **Property 12: Destination display includes all required fields**
    - **Property 35: Admin CRUD round-trip for content entities (Destination)**
    - **Property 36: Cascade delete on destination removal**
    - **Validates: Requirements 3.2, 3.3, 3.4, 3.5, 14.3, 14.8**
  - [x] 5.3 Mount `/api/destinations` router in `server.js`

- [x] 6. Transportation and Hotel — backend
  - [x] 6.1 Implement `TransportationController` with CRUD and search
    - Search filters: `origin`, `destination`, `departureDate` (match date portion)
    - _Requirements: 5.1–5.6, 14.5_
  - [x] 6.2 Implement `HotelController` with CRUD and search
    - Search filters: `destinationId`, `checkIn`, `checkOut`, `guests`
    - _Requirements: 6.1–6.6, 14.4_
  - [x]* 6.3 Write property tests for transportation and hotel search and CRUD
    - **Property 17: Transportation search returns only matching records**
    - **Property 19: Hotel search returns only available hotels for destination and dates**
    - **Property 35: Admin CRUD round-trip for content entities (Hotel, Transportation)**
    - **Validates: Requirements 5.2, 6.2, 14.4, 14.5**
  - [x] 6.4 Mount `/api/transportation` and `/api/hotels` routers in `server.js`

- [x] 7. Trip Planning — backend
  - [x] 7.1 Implement `TripController` with create, list, getById, update, delete handlers
    - Validate departure date not in past, return date after departure, travelers >= 1
    - `list`: return only trips owned by `req.user._id`
    - _Requirements: 4.1–4.8_
  - [x]* 7.2 Write property tests for trip creation, listing, edit, and delete
    - **Property 13: Trip creation round-trip**
    - **Property 14: Trip date and traveler validation**
    - **Property 15: User trips list completeness**
    - **Property 16: Trip edit and delete round-trip**
    - **Validates: Requirements 4.1, 4.2, 4.3, 4.4, 4.6, 4.7, 4.8**
  - [x] 7.3 Mount `/api/trips` router in `server.js`

- [x] 8. Booking and Payment — backend
  - [x] 8.1 Implement `BookingController` with create, list, cancel handlers
    - `create` (hotel): calculate total = pricePerNight × nights; create Booking
    - `create` (transportation): calculate total = pricePerPerson × travelers; create Booking
    - `cancel`: only if travel date is in the future; update status to "cancelled", set cancelledAt
    - `list`: return only bookings for `req.user._id` with Upcoming/Previous categorization metadata
    - _Requirements: 5.4, 5.5, 6.4, 6.5, 10.1–10.6_
  - [x]* 8.2 Write property tests for booking creation, price calculation, listing, and cancellation
    - **Property 18: Transportation total price calculation**
    - **Property 20: Hotel total price calculation**
    - **Property 21: Booking creation round-trip**
    - **Property 28: Bookings list completeness and categorization**
    - **Property 29: Booking cancellation rules**
    - **Validates: Requirements 5.4, 5.5, 6.4, 6.5, 10.1, 10.2, 10.4, 10.5, 10.6**
  - [x] 8.3 Implement `PaymentController` with `simulatePayment` handler
    - Generate confirmation number (nanoid), create Payment record (without raw card number), update Booking status to "paid"
    - Trigger notification creation on payment confirmation
    - _Requirements: 9.1–9.5_
  - [x]* 8.4 Write property tests for payment simulation
    - **Property 26: Payment record integrity**
    - **Property 27: Booking status set to "paid" after payment**
    - **Validates: Requirements 9.2, 9.3, 9.4, 9.5**
  - [x] 8.5 Mount `/api/bookings` and `/api/payments` routers in `server.js`

- [x] 9. Checkpoint — Booking and Payment backend
  - Ensure all tests pass, ask the user if questions arise.

- [x] 10. Itinerary — backend
  - [x] 10.1 Implement `ItineraryController` with getByTrip, addActivity, editActivity, deleteActivity handlers
    - Activities stored embedded in Itinerary document, sorted by day ascending on retrieval
    - _Requirements: 7.1–7.6_
  - [x]* 10.2 Write property tests for itinerary activities
    - **Property 22: Itinerary activities stored and ordered correctly**
    - **Property 23: Activity edit and delete round-trip**
    - **Validates: Requirements 7.2, 7.3, 7.4, 7.5**
  - [x] 10.3 Mount `/api/itineraries` router in `server.js`

- [x] 11. User Profile — backend
  - [x] 11.1 Implement `UserController` with getProfile, updateProfile, changePassword handlers
    - `updateProfile`: validate phone (re-use `isValidPhone`), persist fullName and phone
    - `changePassword`: verify current password with bcrypt, check new === confirmation, hash and persist
    - _Requirements: 11.1–11.8_
  - [x]* 11.2 Write property tests for profile and password change
    - **Property 30: Profile data persistence**
    - **Property 31: Password change correctness**
    - **Validates: Requirements 11.1, 11.2, 11.5, 11.8**
  - [x] 11.3 Mount `/api/users` router in `server.js`

- [x] 12. Notifications — backend
  - [x] 12.1 Implement `NotificationController` with list and markRead handlers
    - Internal helper `createNotification(userId, message, type, bookingId)` called by BookingController and PaymentController
    - _Requirements: 13.1–13.5_
  - [x]* 12.2 Write property tests for notification creation and read-marking
    - **Property 33: Notifications created on booking events**
    - **Validates: Requirements 13.1, 13.2, 13.4**
  - [x] 12.3 Mount `/api/notifications` router in `server.js`

- [ ] 13. Admin — backend
  - [ ] 13.1 Implement `AdminController` with listUsers, updateUserStatus, listAllBookings, updateBookingStatus, getAnalytics handlers
    - `getAnalytics`: count Users, Bookings, Destinations; sum revenue from confirmed Payments
    - _Requirements: 14.1–14.7_
  - [ ]* 13.2 Write property tests for admin analytics and user management
    - **Property 37: Admin analytics counts reflect database state**
    - **Validates: Requirements 14.2**
  - [ ] 13.3 Mount `/api/admin` router (apply both `protect` and `adminOnly` middleware) in `server.js`

- [ ] 14. Checkpoint — Backend complete
  - Ensure all server tests pass, ask the user if questions arise.

- [ ] 15. Frontend foundation
  - [ ] 15.1 Set up React Router v6 routes in `App.jsx`
    - Public routes: `/`, `/explore`, `/destinations/:id`, `/login`, `/register`, `/transportation`, `/hotels`
    - Protected routes (User): `/dashboard`, `/trips`, `/trips/:id`, `/trips/new`, `/itinerary/:tripId`, `/bookings`, `/bookings/summary`, `/bookings/confirmation`, `/profile`, `/notifications`
    - Protected routes (Admin): `/admin`, `/admin/destinations`, `/admin/hotels`, `/admin/transportation`, `/admin/users`, `/admin/bookings`
    - _Requirements: 2.5, 14.1_
  - [ ] 15.2 Implement `AuthContext` in `client/src/context/AuthContext.jsx`
    - Store JWT and user object in localStorage; expose `login(token, user)`, `logout()`, and `isAuthenticated` helpers
    - Create `ProtectedRoute` and `AdminRoute` wrapper components that redirect on auth failure
    - _Requirements: 2.5, 2.6, 2.7, 14.1_
  - [ ] 15.3 Implement the Axios API instance in `client/src/api/index.js`
    - Attach `Authorization: Bearer <token>` to every request
    - Intercept 401 responses and call `logout()` then redirect to `/login`
    - _Requirements: 2.7_

- [ ] 16. Auth pages — frontend
  - [ ] 16.1 Implement Register page (`/register`) with React Hook Form
    - Fields: fullName, email, phone, password; inline validation messages for each field
    - On success: store token + user via AuthContext, redirect to `/dashboard`
    - _Requirements: 1.1–1.8_
  - [ ] 16.2 Implement Login page (`/login`) with React Hook Form
    - Fields: email, password; display generic error on auth failure
    - On success: store token + user via AuthContext, redirect to `/dashboard`
    - _Requirements: 2.1–2.5_

- [ ] 17. Destination pages — frontend
  - [ ] 17.1 Implement Home page (`/`) with all required sections
    - Hero with search bar, Popular Destinations, Featured Hotels, Travel Packages, Why Choose Us, Testimonials
    - Search submission navigates to `/explore?q=<query>`
    - _Requirements: 15.1, 15.2_
  - [ ] 17.2 Implement Explore Destinations page (`/explore`)
    - Fetch from `/api/destinations` with query params from URL search params
    - Cost range and activity type filter controls
    - Display no-results message when empty
    - _Requirements: 3.1–3.6_
  - [x] 17.3 Implement Destination Detail page (`/destinations/:id`)
    - Display all required fields: name, images, description, estimatedCost, attractions, activities
    - "Save" button for authenticated users
    - _Requirements: 3.2_

- [x] 18. Trip pages — frontend
  - [x] 18.1 Implement Create Trip page (`/trips/new`) with React Hook Form
    - Fields: destination (dropdown), departureDate, returnDate, travelers, budget
    - Inline validation for date rules and traveler count; display per-field errors
    - _Requirements: 4.1–4.5_
  - [x] 18.2 Implement My Trips page (`/trips`)
    - Fetch from `/api/trips`; list all user trips with destination name and travel dates
    - Delete button per trip
    - _Requirements: 4.6, 4.8, 12.5_
  - [x] 18.3 Implement Trip Detail page (`/trips/:id`)
    - Display trip info, edit form for dates/travelers/budget, link to itinerary, budget summary
    - _Requirements: 4.7, 8.1–8.4_

- [x] 19. Transportation and Hotel booking pages — frontend
  - [x] 19.1 Implement Transportation Booking page (`/transportation`)
    - Search form: origin, destination, departureDate; display results table with all required fields
    - "Book" button opens traveler count input and confirms booking
    - Display no-results message when empty
    - _Requirements: 5.1–5.6_
  - [x] 19.2 Implement Hotel Booking page (`/hotels`)
    - Search form: destination, checkIn, checkOut, guests; display results cards with all required fields
    - "Book" button confirms booking
    - Display no-results message when empty
    - _Requirements: 6.1–6.6_

- [x] 20. Payment pages — frontend
  - [x] 20.1 Implement Booking Summary page (`/bookings/summary`)
    - Display selected booking details and calculated total price
    - Demo payment form: cardHolderName, masked card number, expiry, CVV (never sent to backend)
    - On confirm: POST to `/api/payments` with bookingId
    - _Requirements: 9.1–9.3_
  - [x] 20.2 Implement Booking Confirmation page (`/bookings/confirmation`)
    - Display confirmation number and booking details from payment response
    - _Requirements: 9.4_

- [x] 21. My Bookings page — frontend
  - [x] 21.1 Implement My Bookings page (`/bookings`)
    - Fetch from `/api/bookings`; display in "Upcoming" and "Previous" tabs
    - Booking detail view showing type, destination/route, dates, total price, payment status
    - Cancel button for Upcoming bookings; show error toast for past booking cancellation attempt
    - _Requirements: 10.1–10.6_

- [x] 22. Itinerary page — frontend
  - [x] 22.1 Implement Itinerary page (`/itinerary/:tripId`)
    - Fetch itinerary from `/api/itineraries/:tripId`
    - Add Activity form: day, startTime, title, description; inline update (no full page reload)
    - Display activities grouped by day in ascending order
    - Edit and delete buttons per activity with optimistic UI updates
    - _Requirements: 7.1–7.6_

- [ ] 23. Budget Calculator — frontend
  - [x] 23.1 Implement `budgetCalculator.js` utility functions
    - `aggregateBookingCosts(bookings)` and `computeBudgetStatus(total, budget)`
    - _Requirements: 8.1–8.4_
  - [ ]* 23.2 Write property tests for budget calculator utilities
    - **Property 24: Budget aggregation invariant**
    - **Property 25: Budget status correctness**
    - **Validates: Requirements 8.1, 8.3, 8.4**
  - [x] 23.3 Integrate budget display into Trip Detail page
    - Show total spend vs. target budget; warning indicator when spend >= budget; remaining amount otherwise
    - _Requirements: 8.2, 8.3, 8.4_

- [x] 24. User Dashboard — frontend
  - [x] 24.1 Implement User Dashboard page (`/dashboard`)
    - Personalized welcome message using authenticated user's fullName
    - Stat cards: trip count, upcoming bookings count, saved destinations count
    - Recent trips list; each trip navigates to `/trips/:id` on click
    - _Requirements: 12.1–12.6_

- [x] 25. User Profile page — frontend
  - [x] 25.1 Implement My Profile page (`/profile`)
    - Display and edit fullName, email (read-only), phone
    - Separate password change form with currentPassword, newPassword, confirmPassword fields
    - Inline validation errors; toast on success
    - _Requirements: 11.1–11.8_

- [x] 26. Notifications — frontend
  - [x] 26.1 Implement notification display using React Toastify
    - Fetch unread notifications on app load; display each via `toast.info()`
    - On display, call `PUT /api/notifications/:id/read`
    - Provide a Notifications page (`/notifications`) listing all past notifications
    - _Requirements: 13.1–13.5_

- [x] 27. Checkpoint — Core frontend complete
  - Ensure all client tests pass and all backend integration tests pass, ask the user if questions arise.

- [ ] 28. Admin Dashboard — frontend
  - [ ] 28.1 Implement Admin Dashboard home page (`/admin`)
    - Fetch and display analytics: total users, total bookings, total destinations, total revenue
    - _Requirements: 14.2_
  - [ ] 28.2 Implement Admin Destinations page (`/admin/destinations`)
    - Table of all destinations with create, edit, delete actions; delete triggers cascade removal
    - _Requirements: 14.3, 14.8_
  - [ ] 28.3 Implement Admin Hotels page (`/admin/hotels`)
    - Table of all hotels with create, edit, delete actions
    - _Requirements: 14.4_
  - [x] 28.4 Implement Admin Transportation page (`/admin/transportation`)
    - Table of all transportation records with create, edit, delete actions
    - _Requirements: 14.5_
  - [ ] 28.5 Implement Admin Users page (`/admin/users`)
    - Table of all users with activate/deactivate toggle
    - _Requirements: 14.6_
  - [ ] 28.6 Implement Admin Bookings page (`/admin/bookings`)
    - Table of all bookings with status update dropdown per booking
    - _Requirements: 14.7_

- [ ] 29. UI polish and shared components
  - [x] 29.1 Build shared Navbar with Lucide React icons, light-blue/white theme, and authenticated user menu
    - Show notification bell with unread count badge; link to `/notifications`
    - _Requirements: 15.4, 15.5_
  - [ ] 29.2 Ensure responsive layout for all pages (min-width 320 px) using Tailwind CSS responsive utilities
    - _Requirements: 15.3_

- [ ] 30. Final checkpoint — Ensure all tests pass
  - Ensure all tests pass (server + client), ask the user if questions arise.

---

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP.
- Each task references specific requirements for traceability.
- Property tests are co-located with implementation tasks to catch regressions early.
- Checkpoints ensure incremental validation at logical boundaries.
- The backend should be built and verified before the frontend so API contracts are stable.
- All property tests use **fast-check** with a minimum of 100 iterations; each test includes the comment `// Feature: travel-planning-booking, Property N: <title>`.

## Task Dependency Graph

```json
{
  "waves": [
    { "wave": 1, "tasks": ["1"] },
    { "wave": 2, "tasks": ["2"] },
    { "wave": 3, "tasks": ["3"] },
    { "wave": 4, "tasks": ["4"] },
    { "wave": 5, "tasks": ["5"] },
    { "wave": 6, "tasks": ["6"] },
    { "wave": 7, "tasks": ["7"] },
    { "wave": 8, "tasks": ["8"] },
    { "wave": 9, "tasks": ["9"] },
    { "wave": 10, "tasks": ["10"] },
    { "wave": 11, "tasks": ["11"] },
    { "wave": 12, "tasks": ["12"] },
    { "wave": 13, "tasks": ["13"] },
    { "wave": 14, "tasks": ["14"] },
    { "wave": 15, "tasks": ["15"] },
    { "wave": 16, "tasks": ["16", "17", "18", "19", "20", "21", "22", "23", "24", "25", "26"] },
    { "wave": 17, "tasks": ["27"] },
    { "wave": 18, "tasks": ["28", "29"] },
    { "wave": 19, "tasks": ["30"] }
  ]
}
```
