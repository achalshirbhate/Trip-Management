/**
 * Authentication API integration tests
 * Uses real MongoDB (from .env loaded via jest.setup.js).
 * Tests: registration, login, duplicate email, invalid input, protected routes, admin access.
 */
process.env.NODE_ENV = 'test';

const request = require('supertest');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const fc = require('fast-check');
const app = require('../server');
const User = require('../src/models/User');

const TEST_EMAIL_PREFIX = 'jest_test_';

jest.setTimeout(60000);

beforeAll(async () => {
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(process.env.MONGO_URI);
  }
});

afterAll(async () => {
  await User.deleteMany({ email: { $regex: `^${TEST_EMAIL_PREFIX}` } });
  if (mongoose.connection.readyState === 1) {
    await mongoose.disconnect();
  }
});

// ── Helpers ─────────────────────────────────────────────────────────────────
let testCounter = 0;
function uniqueEmail() {
  return `${TEST_EMAIL_PREFIX}${Date.now()}_${++testCounter}@example.com`;
}

function makeUser(overrides = {}) {
  return {
    fullName: 'Test User',
    email: uniqueEmail(),
    phone: '1234567890',
    password: 'password123',
    ...overrides,
  };
}

async function registerUser(overrides = {}) {
  const user = makeUser(overrides);
  const res = await request(app).post('/api/auth/register').send(user);
  return { res, user };
}

// ── Registration tests ───────────────────────────────────────────────────────
describe('POST /api/auth/register', () => {
  test('succeeds with valid data and returns token + user profile', async () => {
    const { res } = await registerUser();
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user).toBeDefined();
    expect(res.body.user.password).toBeUndefined();
  });

  test('rejects when fullName is missing', async () => {
    const { res } = await registerUser({ fullName: undefined });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.fields).toContain('fullName');
  });

  test('rejects when email is missing', async () => {
    const { res } = await registerUser({ email: undefined });
    expect(res.status).toBe(400);
    expect(res.body.fields).toContain('email');
  });

  test('rejects when phone is missing', async () => {
    const { res } = await registerUser({ phone: undefined });
    expect(res.status).toBe(400);
    expect(res.body.fields).toContain('phone');
  });

  test('rejects when password is missing', async () => {
    const { res } = await registerUser({ password: undefined });
    expect(res.status).toBe(400);
    expect(res.body.fields).toContain('password');
  });

  test('rejects invalid email format', async () => {
    const { res } = await registerUser({ email: 'not-an-email' });
    expect(res.status).toBe(400);
    expect(res.body.fields).toContain('email');
  });

  test('rejects password shorter than 8 characters', async () => {
    const { res } = await registerUser({ password: 'short' });
    expect(res.status).toBe(400);
    expect(res.body.fields).toContain('password');
  });

  test('rejects phone with non-digit characters', async () => {
    const { res } = await registerUser({ phone: 'abc12345' });
    expect(res.status).toBe(400);
    expect(res.body.fields).toContain('phone');
  });

  test('rejects phone shorter than 7 digits', async () => {
    const { res } = await registerUser({ phone: '12345' });
    expect(res.status).toBe(400);
    expect(res.body.fields).toContain('phone');
  });

  test('rejects duplicate email registration', async () => {
    const email = uniqueEmail();
    await registerUser({ email });
    const { res } = await registerUser({ email }); // same email
    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/already registered/i);
  });

  test('never stores plain-text password', async () => {
    const { res, user } = await registerUser();
    const dbUser = await User.findOne({ email: user.email }).select('+password');
    expect(dbUser.password).not.toBe(user.password);
    expect(dbUser.password).toMatch(/^\$2[aby]\$/); // bcrypt hash
  });

  test('new user has role "user" by default', async () => {
    const { res } = await registerUser();
    expect(res.body.user.role).toBe('user');
  });
});

// ── Login tests ──────────────────────────────────────────────────────────────
describe('POST /api/auth/login', () => {
  let testUser;

  beforeAll(async () => {
    const { res, user } = await registerUser();
    testUser = user;
  });

  test('succeeds with correct credentials and returns token', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: testUser.email, password: testUser.password });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.email).toBe(testUser.email);
  });

  test('returns generic error for wrong password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: testUser.email, password: 'wrongpassword' });
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid email or password');
  });

  test('returns generic error for unrecognised email', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: uniqueEmail(), password: 'somepassword' });
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid email or password');
  });

  test('rejects when email is missing', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ password: testUser.password });
    expect(res.status).toBe(400);
  });

  test('rejects when password is missing', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: testUser.email });
    expect(res.status).toBe(400);
  });
});

// ── Protected route tests ────────────────────────────────────────────────────
describe('GET /api/auth/me', () => {
  test('returns 401 without token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  test('returns user profile with valid token', async () => {
    const { res: reg, user } = await registerUser();
    const { token } = reg.body;

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(user.email);
  });

  test('returns 401 with invalid token', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalidtoken');
    expect(res.status).toBe(401);
  });
});

// ── Admin authorization tests ─────────────────────────────────────────────────
describe('Admin role verification', () => {
  test('regular user has role "user"', async () => {
    const { res } = await registerUser();
    expect(res.body.user.role).toBe('user');
  });

  test('admin user has role "admin" in login response', async () => {
    const adminEmail = uniqueEmail();
    await User.create({
      fullName: 'Admin Test',
      email: adminEmail,
      phone: '1234567890',
      password: 'adminpass123',
      role: 'admin',
    });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: adminEmail, password: 'adminpass123' });

    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe('admin');
    expect(res.body.token).toBeTruthy();
  });
});

// ── Logout test ───────────────────────────────────────────────────────────────
describe('POST /api/auth/logout', () => {
  test('returns success when logged in', async () => {
    const { res: reg } = await registerUser();
    const { token } = reg.body;

    const res = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  test('returns 401 without token', async () => {
    const res = await request(app).post('/api/auth/logout');
    expect(res.status).toBe(401);
  });
});

// ── Property-Based Auth Tests (Properties 1, 5, 6, 7, 8, 9, 10) ───────────────
describe('Property-based authentication & JWT tests', () => {
  // Feature: travel-planning-booking, Property 1: Registration rejects incomplete payloads
  test('Property 1: Registration rejects any payload missing one or more required fields', async () => {
    const required = ['fullName', 'email', 'phone', 'password'];
    await fc.assert(
      fc.asyncProperty(
        fc.subarray(required, { minLength: 1 }),
        async (missingFields) => {
          const payload = makeUser();
          missingFields.forEach((f) => delete payload[f]);
          const res = await request(app).post('/api/auth/register').send(payload);
          expect(res.status).toBe(400);
          expect(res.body.success).toBe(false);
          missingFields.forEach((f) => expect(res.body.fields).toContain(f));
        }
      ),
      { numRuns: 15 }
    );
  });

  // Feature: travel-planning-booking, Property 5: Password stored as hash, never plaintext
  // Feature: travel-planning-booking, Property 6: Duplicate email registration is rejected
  // Feature: travel-planning-booking, Property 7: Successful registration returns JWT and profile
  // Feature: travel-planning-booking, Property 8: Login with correct credentials returns valid JWT
  // Feature: travel-planning-booking, Property 9: Login with wrong credentials returns generic error
  test('Properties 5–9: Registration hashes password, rejects duplicates, and login issues 7d JWT or generic error', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 8, maxLength: 20 }).filter((s) => s.trim().length >= 8),
        fc.stringMatching(/^\d{7,15}$/),
        async (password, phone) => {
          const email = uniqueEmail();
          const reg = await request(app).post('/api/auth/register').send({
            fullName: 'PBT Auth User',
            email,
            phone,
            password,
          });
          expect(reg.status).toBe(201);
          expect(reg.body.token).toBeTruthy();
          expect(reg.body.user).toMatchObject({
            fullName: 'PBT Auth User',
            email: email.toLowerCase(),
            phone,
            role: 'user',
          });

          const dbUser = await User.findOne({ email: email.toLowerCase() }).select('+password');
          expect(dbUser.password).not.toBe(password);
          expect(await bcrypt.compare(password, dbUser.password)).toBe(true);

          const dup = await request(app).post('/api/auth/register').send({
            fullName: 'Dup User',
            email,
            phone,
            password,
          });
          expect(dup.status).toBe(409);

          const loginOk = await request(app).post('/api/auth/login').send({ email, password });
          expect(loginOk.status).toBe(200);
          const decoded = jwt.decode(loginOk.body.token);
          expect(decoded.id).toBe(dbUser._id.toString());
          expect(decoded.role).toBe('user');
          expect(decoded.exp - decoded.iat).toBe(7 * 24 * 60 * 60);

          const loginBad = await request(app)
            .post('/api/auth/login')
            .send({ email, password: `${password}_wrong` });
          expect(loginBad.status).toBe(401);
          expect(loginBad.body.message).toBe('Invalid email or password');
        }
      ),
      { numRuns: 5 }
    );
  });

  // Feature: travel-planning-booking, Property 10: Protected routes require valid JWT
  test('Property 10: Protected user routes return 401 without a valid JWT and succeed with one', async () => {
    const { res: reg } = await registerUser();
    const validToken = reg.body.token;
    const protectedEndpoints = [
      '/api/auth/me',
      '/api/trips',
      '/api/bookings',
      '/api/users/profile',
      '/api/notifications',
    ];

    await fc.assert(
      fc.asyncProperty(
        fc.constantFrom(...protectedEndpoints),
        async (path) => {
          const unauth = await request(app).get(path);
          expect(unauth.status).toBe(401);

          const badAuth = await request(app)
            .get(path)
            .set('Authorization', 'Bearer invalid.jwt.token');
          expect(badAuth.status).toBe(401);

          const authed = await request(app)
            .get(path)
            .set('Authorization', `Bearer ${validToken}`);
          expect(authed.status).toBe(200);
        }
      ),
      { numRuns: 15 }
    );
  });
});
