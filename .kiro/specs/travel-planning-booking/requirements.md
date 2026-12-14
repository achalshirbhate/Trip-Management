# Requirements Document

## Introduction

This document defines the requirements for a complete, modern, responsive Travel Planning & Booking System. The platform enables users to discover travel destinations, plan and manage trips, search and book transportation (flights, trains, buses) and hotels, build day-wise itineraries, track budgets, and manage all bookings from a single web application. The system provides separate experiences for regular users and administrators, backed by JWT-based authentication, a RESTful Express.js API, and a MongoDB database. The design follows a premium white-and-light-blue aesthetic built with React.js and Tailwind CSS.

---

## Glossary

- **System**: The Travel Planning & Booking web application as a whole.
- **User**: An authenticated individual who uses the platform to plan and book travel.
- **Guest**: An unauthenticated visitor browsing the public-facing pages.
- **Admin**: An authenticated user with elevated privileges who manages platform content and data.
- **Destination**: A travel location with descriptive metadata (images, description, cost, attractions, activities).
- **Trip**: A user-created travel plan associating a Destination, travel dates, traveler count, and a budget.
- **Itinerary**: A day-wise schedule of activities belonging to a Trip.
- **Activity**: A single scheduled event within an Itinerary, identified by day, time, title, and description.
- **Hotel**: An accommodation option with name, images, star rating, price per night, facilities, and destination.
- **Transportation**: A travel option (flight, train, or bus) with origin, destination, departure/arrival times, and price.
- **Booking**: A confirmed reservation linking a User to a Hotel or Transportation, with payment status.
- **Payment**: A simulated financial transaction record associated with a Booking (no real card data stored).
- **Notification**: An in-app or reminder message delivered to a User.
- **JWT**: JSON Web Token used for stateless authentication.
- **Auth_Service**: The backend module responsible for user registration, login, and JWT issuance/validation.
- **Booking_Service**: The backend module responsible for creating, updating, and cancelling Bookings.
- **Search_Service**: The backend module responsible for filtering Destinations, Hotels, and Transportation.
- **Budget_Calculator**: The frontend module that aggregates trip costs and compares them to the User-defined budget.
- **Admin_Dashboard**: The frontend and backend interface for Admin management operations.
- **User_Dashboard**: The frontend interface displaying a User's trips, bookings, and saved destinations.

---

## Requirements

### Requirement 1: User Registration

**User Story:** As a Guest, I want to create an account, so that I can access personalized trip planning and booking features.

#### Acceptance Criteria

1. THE Auth_Service SHALL accept a registration request if and only if it contains all required fields: full name, email address, phone number, and password; IF any required field is absent, THEN THE Auth_Service SHALL reject the request and return a descriptive error identifying the missing fields.
2. WHEN a registration request is received, THE Auth_Service SHALL validate that the email address conforms to standard email format.
3. WHEN a registration request is received, THE Auth_Service SHALL validate that the password is at least 8 characters long.
4. WHEN a registration request is received, THE Auth_Service SHALL validate that the phone number contains only digits and is between 7 and 15 characters long.
5. WHEN a valid registration request is received and the email address is not already registered, THE Auth_Service SHALL hash the password using bcrypt and persist the User record in the Users collection.
6. IF a registration request contains an email address already associated with an existing User, THEN THE Auth_Service SHALL return an error response indicating the email is already in use.
7. IF a registration request fails validation, THEN THE Auth_Service SHALL return a descriptive error response identifying the invalid fields.
8. WHEN a User is successfully registered, THE Auth_Service SHALL return a JWT and the User's profile data.

---

### Requirement 2: User Authentication

**User Story:** As a registered User, I want to log in and log out securely, so that my account and bookings are protected.

#### Acceptance Criteria

1. THE Auth_Service SHALL accept a login request containing an email address and password.
2. WHEN a login request is received, THE Auth_Service SHALL verify the password against the stored bcrypt hash for the matching email.
3. WHEN credentials are valid, THE Auth_Service SHALL issue a JWT containing the User's ID and role, with an expiry of 7 days.
4. IF a login request contains an unrecognised email or an incorrect password, THEN THE Auth_Service SHALL return a generic authentication failure response without specifying which field is incorrect.
5. WHEN a User logs out, THE System SHALL remove the JWT from client-side storage and redirect the User to the Home Page.
6. WHILE a User holds a valid JWT, THE System SHALL grant access to all authenticated routes without requiring re-login.
7. IF a request to an authenticated route is made without a valid JWT, THEN THE System SHALL return exactly a 401 Unauthorized response.

---

### Requirement 3: Destination Discovery

**User Story:** As a User or Guest, I want to browse and search travel destinations, so that I can find places that match my interests.

#### Acceptance Criteria

1. THE System SHALL display a publicly accessible Explore Destinations page listing all active Destinations.
2. WHEN a Destination is displayed, THE System SHALL show the Destination's name, representative image, short description, estimated cost, available attractions, and available activities.
3. WHEN a search query is submitted on the Explore Destinations page, THE Search_Service SHALL return Destinations whose name or description contains the query string (case-insensitive).
4. WHEN a filter is applied by cost range, THE Search_Service SHALL return only Destinations whose estimated cost falls within the specified range.
5. WHEN a filter is applied by activity type, THE Search_Service SHALL return only Destinations that include the specified activity.
6. IF no Destinations match the search or filter criteria, THEN THE System SHALL display a no-results message.

---

### Requirement 4: Trip Planning

**User Story:** As a User, I want to create and save trip plans, so that I can organise my travel intentions before booking.

#### Acceptance Criteria

1. WHEN a User submits a trip creation form, THE System SHALL record a Trip with the selected Destination, departure date, return date, number of travelers, and target budget.
2. WHEN a trip creation form is submitted, THE System SHALL validate that the departure date is not in the past.
3. WHEN a trip creation form is submitted, THE System SHALL validate that the return date is after the departure date.
4. WHEN a trip creation form is submitted, THE System SHALL validate that the number of travelers is at least 1.
5. IF a trip creation form fails validation, THEN THE System SHALL return a descriptive error identifying each invalid field.
6. THE System SHALL ensure that at all times, the view-all-trips capability returns every Trip owned by the authenticated User, regardless of whether the User is currently viewing the trips list.
7. THE System SHALL allow a User to edit the dates, traveler count, and budget of an existing Trip that has not yet been completed.
8. THE System SHALL allow a User to delete a Trip they own.

---

### Requirement 5: Transportation Search and Booking

**User Story:** As a User, I want to search and book transportation options, so that I can arrange travel between locations.

#### Acceptance Criteria

1. THE System SHALL provide a Transportation Booking page where a User can search for available Transportation by origin, destination, and departure date.
2. WHEN a transportation search is submitted, THE Search_Service SHALL return Transportation records matching the specified origin, destination, and departure date.
3. WHEN Transportation results are displayed, THE System SHALL show each option's type (flight, train, or bus), carrier name, departure and arrival times, duration, and price per person.
4. WHEN a User selects a Transportation option and confirms a booking, THE Booking_Service SHALL create a Booking record linking the User, the Transportation, and the number of travelers.
5. WHEN a Transportation Booking is created, THE Booking_Service SHALL calculate the total price as the per-person price multiplied by the number of travelers (including when the per-person price is $0.00, yielding a $0.00 total) and record it on the Booking.
6. IF no Transportation options match the search criteria, THEN THE System SHALL display a no-results message.

---

### Requirement 6: Hotel Search and Booking

**User Story:** As a User, I want to search for hotels and make reservations, so that I can arrange accommodation for my trip.

#### Acceptance Criteria

1. THE System SHALL provide a Hotel Booking page where a User can search for Hotels by destination, check-in date, check-out date, and number of guests.
2. WHEN a hotel search is submitted, THE Search_Service SHALL return Hotels associated with the specified destination that are available for the requested dates.
3. WHEN Hotel results are displayed, THE System SHALL show each Hotel's name, images, star rating, price per night, and listed facilities.
4. WHEN a User selects a Hotel and confirms a booking, THE Booking_Service SHALL create a Booking record linking the User, the Hotel, check-in date, check-out date, and number of guests.
5. WHEN a Hotel Booking is created, THE Booking_Service SHALL calculate the total price as the nightly rate multiplied by the number of nights and record it on the Booking.
6. IF no Hotels match the search criteria, THEN THE System SHALL display a no-results message.

---

### Requirement 7: Itinerary Management

**User Story:** As a User, I want to build a day-wise itinerary for my trip, so that I can plan each day's activities in detail.

#### Acceptance Criteria

1. THE System SHALL allow a User to create an Itinerary associated with an existing Trip.
2. WHEN an Activity is added to an Itinerary, THE System SHALL record the day number, start time, activity title, and optional description.
3. THE System SHALL display Itinerary Activities grouped by day in ascending day order.
4. THE System SHALL allow a User to edit any Activity within an Itinerary they own.
5. THE System SHALL allow a User to delete any Activity within an Itinerary they own.
6. WHEN an Activity is added, edited, or deleted, THE System SHALL immediately reflect the change in the displayed Itinerary without requiring a full page reload.

---

### Requirement 8: Budget Management

**User Story:** As a User, I want the system to calculate my total trip costs and compare them against my budget, so that I can avoid overspending.

#### Acceptance Criteria

1. THE Budget_Calculator SHALL aggregate the costs of all Bookings (Transportation and Hotels) associated with a given Trip.
2. WHEN the aggregated cost is computed, THE Budget_Calculator SHALL display the total estimated spend alongside the User's target budget for the Trip.
3. WHEN the total estimated spend equals or exceeds the target budget — including when both values are $0.00 — THE Budget_Calculator SHALL display a visual warning indicator to the User.
4. WHEN the total estimated spend is below the target budget, THE Budget_Calculator SHALL display the remaining budget amount.
5. THE Budget_Calculator SHALL update the displayed totals in real time whenever a new Booking is added to or removed from a Trip.

---

### Requirement 9: Payment Simulation

**User Story:** As a User, I want to complete a simulated payment for my bookings, so that I can experience the full booking flow without real financial transactions.

#### Acceptance Criteria

1. THE System SHALL present a Booking Summary page showing the User's selected Hotel or Transportation details and the calculated total price before payment.
2. WHEN a User confirms payment on the Booking Summary page, THE System SHALL create a Payment record with a generated confirmation number, the booking total, and a status of "confirmed".
3. THE System SHALL accept demo payment form input (card holder name, masked card number, expiry, CVV) for UI completeness but SHALL NOT persist any raw card data to the database.
4. WHEN a Payment is successfully simulated, THE System SHALL display a Booking Confirmation page showing the confirmation number and booking details; the Payment record and Booking payment status SHALL remain "confirmed" and "paid" respectively regardless of whether the confirmation page renders successfully.
5. WHEN a Payment is successfully simulated, THE System SHALL update the associated Booking's payment status to "paid".

---

### Requirement 10: Booking Management

**User Story:** As a User, I want to view, track, and cancel my bookings, so that I can manage my travel reservations.

#### Acceptance Criteria

1. THE System SHALL provide a My Bookings page listing all Bookings belonging to the authenticated User.
2. WHEN Bookings are displayed, THE System SHALL categorise them as "Upcoming" if the travel date is in the future, or "Previous" if the travel date is in the past.
3. WHEN a Booking detail is viewed, THE System SHALL display the booking type, destination or route, dates, total price, and payment status.
4. THE System SHALL allow a User to cancel an Upcoming Booking.
5. WHEN a User cancels a Booking, THE Booking_Service SHALL update the Booking status to "cancelled" and record the cancellation timestamp.
6. IF a User attempts to cancel a Booking whose travel date has already passed, THEN THE System SHALL display an error indicating the booking cannot be cancelled.

---

### Requirement 11: User Profile Management

**User Story:** As a User, I want to view and update my profile information, so that my account details remain accurate.

#### Acceptance Criteria

1. THE System SHALL provide a My Profile page that always displays the authenticated User's full name, email address, and phone number regardless of navigation path.
2. THE System SHALL allow a User to update their full name and phone number.
3. WHEN profile changes are submitted, THE System SHALL validate that the phone number contains only digits and is between 7 and 15 characters long.
4. IF profile changes fail validation, THEN THE System SHALL return a descriptive error identifying each invalid field.
5. THE System SHALL allow a User to change their password by providing their current password, a new password, and a confirmation of the new password.
6. WHEN a password change request is submitted, THE System SHALL verify the current password against the stored bcrypt hash before accepting the change.
7. WHEN a new password is accepted, THE Auth_Service SHALL hash it with bcrypt and persist the updated hash.
8. IF the new password and confirmation do not match, THEN THE System SHALL display an error before submitting the request.

---

### Requirement 12: User Dashboard

**User Story:** As a User, I want a personalised dashboard summarising my travel activity, so that I can quickly see the status of my trips and bookings.

#### Acceptance Criteria

1. THE User_Dashboard SHALL display a personalised welcome message using the authenticated User's full name.
2. THE User_Dashboard SHALL display the total count of Trips created by the User.
3. THE User_Dashboard SHALL display the count of Upcoming Bookings for the User.
4. THE User_Dashboard SHALL display the count of Destinations saved by the User.
5. THE User_Dashboard SHALL display a list of the User's most recent Trips with their destination name and travel dates.
6. WHEN a User clicks on a Trip in the dashboard, THE System SHALL navigate to the full Trip detail page.

---

### Requirement 13: Notifications

**User Story:** As a User, I want to receive in-app notifications about my bookings and upcoming trips, so that I am reminded of important travel events.

#### Acceptance Criteria

1. WHEN a Booking is confirmed, THE System SHALL create a Notification for the User with the booking confirmation details.
2. WHEN a Booking is cancelled, THE System SHALL create a Notification for the User confirming the cancellation.
3. THE System SHALL display unread Notifications to the User via the React Toastify notification component.
4. WHEN a Notification is displayed, THE System SHALL mark it as read.
5. THE System SHALL provide access to all past Notifications for a User.

---

### Requirement 14: Admin Dashboard and Content Management

**User Story:** As an Admin, I want to manage users, destinations, hotels, transportation, and bookings from a central dashboard, so that I can maintain platform content and oversee operations.

#### Acceptance Criteria

1. THE Admin_Dashboard SHALL be accessible only to Users whose role is "admin"; IF a User whose role is not "admin" attempts to access any Admin_Dashboard route, THEN THE System SHALL return exactly a 403 Forbidden response.
2. THE Admin_Dashboard SHALL display platform analytics including total registered Users, total Bookings, total Destinations, and total revenue from confirmed Payments.
3. THE Admin_Dashboard SHALL allow an Admin to create, read, update, and delete Destination records.
4. THE Admin_Dashboard SHALL allow an Admin to create, read, update, and delete Hotel records.
5. THE Admin_Dashboard SHALL allow an Admin to create, read, update, and delete Transportation records.
6. THE Admin_Dashboard SHALL allow an Admin to view all User accounts and deactivate or reactivate a User account.
7. THE Admin_Dashboard SHALL allow an Admin to view all Bookings and manually update a Booking's status.
8. WHEN an Admin deletes a Destination, THE System SHALL also remove all associated Hotels and Transportation records linked exclusively to that Destination.

---

### Requirement 15: Home Page and Public Interface

**User Story:** As a Guest or User, I want an engaging and informative home page, so that I can quickly understand the platform's value and start exploring.

#### Acceptance Criteria

1. THE System SHALL render a publicly accessible Home Page containing a hero section with a destination search bar, a Popular Destinations section, a Featured Hotels section, a Travel Packages section, a "Why Choose Us" section, and a Testimonials section.
2. WHEN a destination search is submitted from the Home Page hero section, THE System SHALL navigate to the Explore Destinations page and pre-populate the search query.
3. THE System SHALL ensure all pages render correctly on screen widths of 320 px and above, using a responsive layout via Tailwind CSS.
4. THE System SHALL apply a consistent white and light-blue color theme across all pages.
5. THE System SHALL use Lucide React icons consistently throughout the interface.
