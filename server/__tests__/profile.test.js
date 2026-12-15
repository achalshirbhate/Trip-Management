/**
 * User Profile & Saved Destinations API integration & property tests
 * Requirements: 11.1–11.8, 12.4
 *
 * Property 30: Profile data persistence
 * Property 31: Password change correctness
 */
process.env.NODE_ENV = 'test';

const request = require('supertest');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const fc = require('fast-check');
const app = require('../server');
const User = require('../src/models/User');
const Destination = require('../src/models/Destination');

jest.setTimeout(60000);

const TS = Date.now();
const PREFIX = `jprof_${TS}_`;

let user1Token;
let user1Id;
let user1Email;
let user2Token;
let user2Id;
let user2Email;
let dest1Id;
let dest2Id;

beforeAll(async () => {
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(process.env.MONGO_URI);
  }

  user1Email = `${PREFIX}u1@test.com`;
  const u1 = await request(app).post('/api/auth/register').send({
    fullName: 'Profile User 1',
    email: user1Email,
    phone: '1234567890',
    password: 'password123',
  });
  user1Token = u1.body.token;
  user1Id = u1.body.user._id;

  user2Email = `${PREFIX}u2@test.com`;
  const u2 = await request(app).post('/api/auth/register').send({
    fullName: 'Profile User 2',
    email: user2Email,
    phone: '0987654321',
    password: 'password123',
  });
  user2Token = u2.body.token;
  user2Id = u2.body.user._id;

  const d1 = await Destination.create({
    name: `${PREFIX}Kyoto`,
    description: 'Temples and gardens',
    country: 'Japan',
    estimatedCost: 2400,
  });
  dest1Id = d1._id.toString();

  const d2 = await Destination.create({
    name: `${PREFIX}Lisbon`,
    description: 'Coastal hills',
    country: 'Portugal',
    estimatedCost: 1900,
  });
  dest2Id = d2._id.toString();
});

afterAll(async () => {
  await Destination.deleteMany({ name: { $regex: `^${PREFIX}` } });
  await User.deleteMany({ email: { $regex: `^${PREFIX}` } });
  if (mongoose.connection.readyState === 1) await mongoose.disconnect();
});

// ── Authentication enforcement ────────────────────────────────────────────────
describe('Authentication enforcement (401)', () => {
  test('all user profile and saved-destination routes require JWT', async () => {
    const calls = [
      request(app).get('/api/users/profile'),
      request(app).put('/api/users/profile').send({ fullName: 'X' }),
      request(app).patch('/api/users/change-password').send({}),
      request(app).get('/api/users/saved-destinations'),
      request(app).post('/api/users/saved-destinations').send({ destinationId: dest1Id }),
      request(app).delete(`/api/users/saved-destinations/${dest1Id}`),
    ];
    const results = await Promise.all(calls);
    results.forEach((r) => expect(r.status).toBe(401));
  });
});

// ── Profile retrieval & updates ───────────────────────────────────────────────
describe('GET & PUT /api/users/profile', () => {
  test('GET /api/users/profile returns logged-in user profile without password', async () => {
    const res = await request(app)
      .get('/api/users/profile')
      .set('Authorization', `Bearer ${user1Token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.user.email).toBe(user1Email);
    expect(res.body.user.fullName).toBe('Profile User 1');
    expect(res.body.user.phone).toBe('1234567890');
    expect(res.body.user.role).toBe('user');
    expect(res.body.user.password).toBeUndefined();
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  test('PUT /api/users/profile updates fullName, email, and phone and persists in MongoDB', async () => {
    const newEmail = `${PREFIX}u1_updated@test.com`;
    const res = await request(app)
      .put('/api/users/profile')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        fullName: 'Updated Profile One',
        email: newEmail,
        phone: '5556667777',
      });

    expect(res.status).toBe(200);
    expect(res.body.user.fullName).toBe('Updated Profile One');
    expect(res.body.user.email).toBe(newEmail);
    expect(res.body.user.phone).toBe('5556667777');
    expect(res.body.user.password).toBeUndefined();

    // Verify user2 profile was unaffected
    const u2Res = await request(app)
      .get('/api/users/profile')
      .set('Authorization', `Bearer ${user2Token}`);
    expect(u2Res.body.user.email).toBe(user2Email);

    user1Email = newEmail;
  });

  test('rejects duplicate email update -> 409', async () => {
    const res = await request(app)
      .put('/api/users/profile')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ email: user2Email });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.fields).toContain('email');
  });

  test('rejects invalid phone, invalid email, and short fullName -> 400', async () => {
    const res = await request(app)
      .put('/api/users/profile')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ fullName: 'A', email: 'invalid-email', phone: '12abc' });

    expect(res.status).toBe(400);
    expect(res.body.fields).toEqual(expect.arrayContaining(['fullName', 'email', 'phone']));
  });

  test('prevents role escalation or account status tampering -> 403', async () => {
    const roleAttempt = await request(app)
      .put('/api/users/profile')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ fullName: 'Hacker', role: 'admin' });
    expect(roleAttempt.status).toBe(403);

    const activeAttempt = await request(app)
      .put('/api/users/profile')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ isActive: false });
    expect(activeAttempt.status).toBe(403);

    const dbUser = await User.findById(user1Id);
    expect(dbUser.role).toBe('user');
    expect(dbUser.isActive).toBe(true);
  });
});

// ── Change password ───────────────────────────────────────────────────────────
describe('PATCH /api/users/change-password', () => {
  test('rejects incorrect current password -> 400', async () => {
    const res = await request(app)
      .patch('/api/users/change-password')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        currentPassword: 'wrongpassword',
        newPassword: 'newpassword123',
        confirmPassword: 'newpassword123',
      });

    expect(res.status).toBe(400);
    expect(res.body.fields).toContain('currentPassword');
  });

  test('rejects mismatched newPassword & confirmPassword -> 400', async () => {
    const res = await request(app)
      .patch('/api/users/change-password')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        currentPassword: 'password123',
        newPassword: 'newpassword123',
        confirmPassword: 'differentpassword',
      });

    expect(res.status).toBe(400);
    expect(res.body.fields).toContain('confirmPassword');
  });

  test('rejects short newPassword (< 8 chars) -> 400', async () => {
    const res = await request(app)
      .patch('/api/users/change-password')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        currentPassword: 'password123',
        newPassword: 'short',
        confirmPassword: 'short',
      });

    expect(res.status).toBe(400);
    expect(res.body.fields).toContain('newPassword');
  });

  test('hashes new password with bcrypt, persists it, and allows login with new password', async () => {
    const newPass = 'SecurePass2026!';
    const res = await request(app)
      .patch('/api/users/change-password')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        currentPassword: 'password123',
        newPassword: newPass,
        confirmPassword: newPass,
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    // Check MongoDB stored bcrypt hash, never plaintext
    const dbUser = await User.findById(user1Id).select('+password');
    expect(dbUser.password).not.toBe(newPass);
    expect(await bcrypt.compare(newPass, dbUser.password)).toBe(true);

    // Old password login fails
    const oldLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: user1Email, password: 'password123' });
    expect(oldLogin.status).toBe(401);

    // New password login succeeds
    const newLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: user1Email, password: newPass });
    expect(newLogin.status).toBe(200);
    user1Token = newLogin.body.token;
  });
});

// ── Saved Destinations ────────────────────────────────────────────────────────
describe('Saved Destinations APIs', () => {
  test('saves destination, prevents duplicates, lists populated destinations, and removes cleanly', async () => {
    // Save dest1
    const save1 = await request(app)
      .post('/api/users/saved-destinations')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ destinationId: dest1Id });
    expect(save1.status).toBe(201);
    expect(save1.body.data.map((d) => d._id)).toContain(dest1Id);
    expect(save1.body.user.savedDestinations).toContain(dest1Id);

    // Prevent duplicate
    const dup = await request(app)
      .post('/api/users/saved-destinations')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ destinationId: dest1Id });
    expect(dup.status).toBe(409);

    // Save dest2
    const save2 = await request(app)
      .post(`/api/users/saved-destinations/${dest2Id}`)
      .set('Authorization', `Bearer ${user1Token}`);
    expect(save2.status).toBe(201);
    expect(save2.body.data).toHaveLength(2);

    // User2 does not see user1's saved destinations
    const u2Saved = await request(app)
      .get('/api/users/saved-destinations')
      .set('Authorization', `Bearer ${user2Token}`);
    expect(u2Saved.status).toBe(200);
    expect(u2Saved.body.data).toHaveLength(0);

    // Remove dest1
    const del = await request(app)
      .delete(`/api/users/saved-destinations/${dest1Id}`)
      .set('Authorization', `Bearer ${user1Token}`);
    expect(del.status).toBe(200);
    expect(del.body.data.map((d) => d._id)).not.toContain(dest1Id);
    expect(del.body.data.map((d) => d._id)).toContain(dest2Id);

    // Removing non-saved destination returns 404
    const delMissing = await request(app)
      .delete(`/api/users/saved-destinations/${dest1Id}`)
      .set('Authorization', `Bearer ${user1Token}`);
    expect(delMissing.status).toBe(404);
  });

  test('validates destinationId format and existence', async () => {
    const badId = await request(app)
      .post('/api/users/saved-destinations')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ destinationId: 'invalid-id' });
    expect(badId.status).toBe(400);

    const missingId = await request(app)
      .post('/api/users/saved-destinations')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ destinationId: new mongoose.Types.ObjectId().toString() });
    expect(missingId.status).toBe(404);
  });
});

// ── Property-Based Tests (fast-check) ─────────────────────────────────────────
describe('Property-based profile & password tests', () => {
  // Feature: travel-planning-booking, Property 30: Profile data persistence
  test('Property 30: Valid profile updates persist and round-trip via GET /api/users/profile', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 2, maxLength: 25 }).filter((s) => s.trim().length >= 2),
        fc.stringMatching(/^\d{7,15}$/),
        async (fullName, phone) => {
          const putRes = await request(app)
            .put('/api/users/profile')
            .set('Authorization', `Bearer ${user2Token}`)
            .send({ fullName, phone });
          expect(putRes.status).toBe(200);

          const getRes = await request(app)
            .get('/api/users/profile')
            .set('Authorization', `Bearer ${user2Token}`);
          expect(getRes.status).toBe(200);
          expect(getRes.body.user.fullName).toBe(fullName.trim());
          expect(getRes.body.user.phone).toBe(phone);
        }
      ),
      { numRuns: 15 }
    );
  });

  // Feature: travel-planning-booking, Property 31: Password change correctness
  test('Property 31: Password change hashes password and rejects mismatched confirmation', async () => {
    let currentPw = 'password123';
    await fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 8, maxLength: 20 }).filter((s) => s.trim().length >= 8),
        async (nextPw) => {
          // Mismatched confirm fails
          const mismatch = await request(app)
            .patch('/api/users/change-password')
            .set('Authorization', `Bearer ${user2Token}`)
            .send({
              currentPassword: currentPw,
              newPassword: nextPw,
              confirmPassword: `${nextPw}_mismatch`,
            });
          expect(mismatch.status).toBe(400);

          // Valid change succeeds and verifies bcrypt hash
          const ok = await request(app)
            .patch('/api/users/change-password')
            .set('Authorization', `Bearer ${user2Token}`)
            .send({
              currentPassword: currentPw,
              newPassword: nextPw,
              confirmPassword: nextPw,
            });
          expect(ok.status).toBe(200);

          const dbUser = await User.findById(user2Id).select('+password');
          expect(dbUser.password).not.toBe(nextPw);
          expect(await bcrypt.compare(nextPw, dbUser.password)).toBe(true);
          currentPw = nextPw;
        }
      ),
      { numRuns: 5 }
    );
  }, 120000);
});
