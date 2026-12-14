/**
 * Authentication API integration tests
 * Uses real MongoDB (from .env loaded via jest.setup.js).
 * Tests: registration, login, duplicate email, invalid input, protected routes, admin access.
 */
process.env.NODE_ENV = 'test';

const request = require('supertest');
const mongoose = require('mongoose');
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
