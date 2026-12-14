# WanderWay — Travel Planning & Booking System

A full-stack travel planning and booking web application built with React.js, Node.js/Express, and MongoDB.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS, React Router v6 |
| Backend | Node.js, Express 5, MongoDB, Mongoose |
| Auth | JWT (7-day expiry), bcryptjs |
| Testing | Jest, Supertest, mongodb-memory-server |

## Features Implemented

- **Phase 1** — Authentication (register, login, JWT, middleware)
- **Phase 2** — Destinations (search, filter, admin CRUD), Hotels (search, filter, admin CRUD)
- **Phase 3** — Transportation (search by origin/destination/date/type/price, sort, pagination, admin CRUD)

## Project Structure

```
sd-project/
├── client/          # React + Vite frontend
│   └── src/
│       ├── api/         # Axios API client
│       ├── components/  # Shared components (Navbar, Footer, etc.)
│       ├── context/     # AuthContext
│       └── pages/       # All page components
└── server/          # Express backend
    ├── src/
    │   ├── controllers/ # Route handlers
    │   ├── middleware/  # auth, admin, error handler
    │   ├── models/      # Mongoose models
    │   ├── routes/      # Express routers
    │   └── utils/       # validators, jwtHelper
    └── __tests__/       # Integration tests
```

## Setup

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)

### Backend

```bash
cd server
cp .env.example .env        # fill in MONGO_URI and JWT_SECRET
npm install
npm run dev                 # starts on port 5000
```

### Frontend

```bash
cd client
npm install
npm run dev                 # starts on port 5173
```

### Run Tests

```bash
cd server
npm test
```

## API Endpoints

### Auth
| Method | Path | Description |
|---|---|---|
| POST | /api/auth/register | Register new user |
| POST | /api/auth/login | Login |

### Destinations
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | /api/destinations | — | List/search destinations |
| GET | /api/destinations/:id | — | Get by ID |
| POST | /api/destinations | Admin | Create |
| PUT | /api/destinations/:id | Admin | Update |
| DELETE | /api/destinations/:id | Admin | Delete (cascade) |

### Hotels
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | /api/hotels | — | List/search hotels |
| GET | /api/hotels/:id | — | Get by ID |
| POST | /api/hotels | Admin | Create |
| PUT | /api/hotels/:id | Admin | Update |
| DELETE | /api/hotels/:id | Admin | Delete |

### Transportation
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | /api/transportation | — | List/search with filters |
| GET | /api/transportation/search | — | Search alias |
| GET | /api/transportation/:id | — | Get by ID |
| POST | /api/transportation | Admin | Create |
| PUT | /api/transportation/:id | Admin | Update |
| DELETE | /api/transportation/:id | Admin | Delete |
