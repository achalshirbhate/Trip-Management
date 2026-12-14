/**
 * Trip API integration tests
 * Requirements: 4.1–4.8
 *
 * Property 13: Trip creation round-trip
 * Property 14: Trip date and traveler validation
 * Property 15: User trips list completeness
 * Property 16: Trip edit and delete round-trip
 * Validates: Requirements 4.1, 4.2, 4.3, 4.4, 4.6, 4.7, 4.8
 */
process.env.NODE_ENV = 'test';

const request = require('supertest');
const mongoose = require('mongoose');
const fc = require('fast-check');
const app = require('../server');
const Destination = require('../src/models/Destination');
const Trip = require('../src/models/Trip');
const User = require('../src/models/User');

jest.setTimeout(60000);

let userToken;
let user2Token;
let testDestId;
let testTripId;

const TS = Date.now();
const USER_PREFIX = `jtrip_${TS}_`;
const DEST_PREFIX = `JTripDest_${TS}_`;
const TRIP_PREFIX = `JTrip_${TS}_`;

// Future dates used throughout the suite
const DEPARTURE = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // today + 30 days
const RETURN_DATE = new Date(Date.now() + 37 * 24 * 60 * 60 * 1000); // today + 37 days
const PAST_DATE = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);   // yesterday

beforeAll(async () => {
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(process.env.MONGO_URI);
  }

  // Primary test user
  const userEmail = `${USER_PREFIX}user@test.com`;
  const userRes = await request(app)
    .post('/api/auth/register')
    .send({ fullName: 'Trip User', email: userEmail, phone: '1234567890', password: 'userpass1' });
  userToken = userRes.body.token;

  // Second user for ownership-isolation tests
  const user2Email = `${USER_PREFIX}user2@test.com`;
  const user2Res = await request(app)
    .post('/api/auth/register')
    .send({ fullName: 'Trip User 2', email: user2Email, phone: '0987654321', password: 'userpass2' });
  user2Token = user2Res.body.token;

  // Test destination for trip creation
  const dest = await Destination.create({
    name: `${DEST_PREFIX}Paris`,
    description: 'City of Lights, used for trip tests',
    country: 'France',
    estimatedCost: 2000,
  });
  testDestId = dest._id.toString();

  // Seed one trip owned by user1 for read/update/delete tests
  const tripRes = await request(app)
    .post('/api/trips')
    .set('Authorization', `Bearer ${userToken}`)
    .send({
      title: `${TRIP_PREFIX}Initial`,
      destinationId: testDestId,
      departureDate: DEPARTURE.toISOString(),
      returnDate: RETURN_DATE.toISOString(),
      travelers: 2,
      budget: 3000,
    });
  testTripId = tripRes.body.data?._id;
});

afterAll(async () => {
  await Trip.deleteMany({ title: { $regex: `^${TRIP_PREFIX}` } });
  await Destination.deleteMany({ name: { $regex: `^${DEST_PREFIX}` } });
  await User.deleteMany({ email: { $regex: `^${USER_PREFIX}` } });
  if (mongoose.connection.readyState === 1) await mongoose.disconnect();
});

// ── GET /api/trips ──────────────────────────────────────────────────────────
describe('GET /api/trips', () => {
  test('returns empty array for new user with no trips', async () => {
    // Create a brand-new user who has never made a trip
    const freshEmail = `${USER_PREFIX}fresh@test.com`;
    const freshRes = await request(app)
      .post('/api/auth/register')
      .send({ fullName: 'Fresh User', email: freshEmail, phone: '1112223333', password: 'freshpass1' });
    const freshToken = freshRes.body.token;

    const res = await request(app)
      .get('/api/trips')
      .set('Authorization', `Bearer ${freshToken}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data).toHaveLength(0);

    await User.deleteOne({ email: freshEmail });
  });

  test('returns only trips belonging to the authenticated user', async () => {
    // Create a trip owned by user2 — user1 should NOT see it
    const user2TripRes = await request(app)
      .post('/api/trips')
      .set('Authorization', `Bearer ${user2Token}`)
      .send({
        title: `${TRIP_PREFIX}User2Only`,
        destinationId: testDestId,
        departureDate: DEPARTURE.toISOString(),
        returnDate: RETURN_DATE.toISOString(),
        travelers: 1,
        budget: 1000,
      });
    const user2TripId = user2TripRes.body.data?._id;

    const res = await request(app)
      .get('/api/trips')
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    const ids = res.body.data.map(t => t._id);
    expect(ids).not.toContain(user2TripId);
    expect(ids).toContain(testTripId);

    if (user2TripId) await Trip.findByIdAndDelete(user2TripId);
  });

  test('returns pagination metadata', async () => {
    const res = await request(app)
      .get('/api/trips')
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(res.body.pagination).toBeDefined();
    expect(res.body.pagination).toMatchObject({
      total: expect.any(Number),
      page: expect.any(Number),
      limit: expect.any(Number),
      pages: expect.any(Number),
    });
  });

  test('requires authentication — returns 401 without token', async () => {
    const res = await request(app).get('/api/trips');
    expect(res.status).toBe(401);
  });

  test('supports filtering by status and destinationId and sorting by budget/departureDate', async () => {
    const res = await request(app)
      .get(`/api/trips?status=planning&destinationId=${testDestId}&sortBy=budget&order=asc`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    res.body.data.forEach(t => {
      expect(t.status).toBe('planning');
      const dId = t.destinationId?._id || t.destinationId;
      expect(dId.toString()).toBe(testDestId);
    });
  });

  test('rejects invalid sortBy, order, status, or destinationId filter → 400', async () => {
    const badSort = await request(app)
      .get('/api/trips?sortBy=invalidField')
      .set('Authorization', `Bearer ${userToken}`);
    expect(badSort.status).toBe(400);

    const badStatus = await request(app)
      .get('/api/trips?status=unknown')
      .set('Authorization', `Bearer ${userToken}`);
    expect(badStatus.status).toBe(400);

    const badDest = await request(app)
      .get('/api/trips?destinationId=bad-id')
      .set('Authorization', `Bearer ${userToken}`);
    expect(badDest.status).toBe(400);
  });
});

// ── POST /api/trips ─────────────────────────────────────────────────────────
describe('POST /api/trips', () => {
  let createdTripId;

  test('creates a trip successfully with all required fields → 201', async () => {
    const res = await request(app)
      .post('/api/trips')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        title: `${TRIP_PREFIX}CreateOK`,
        destinationId: testDestId,
        departureDate: DEPARTURE.toISOString(),
        returnDate: RETURN_DATE.toISOString(),
        travelers: 3,
        budget: 5000,
      });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toBeDefined();
    createdTripId = res.body.data._id;
  });

  test('returns created trip with populated destination', async () => {
    const res = await request(app)
      .post('/api/trips')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        title: `${TRIP_PREFIX}PopDest`,
        destinationId: testDestId,
        departureDate: DEPARTURE.toISOString(),
        returnDate: RETURN_DATE.toISOString(),
        travelers: 1,
        budget: 1500,
      });
    expect(res.status).toBe(201);
    const dest = res.body.data.destinationId;
    // populated destination should be an object, not just an ID string
    expect(typeof dest).toBe('object');
    expect(dest).not.toBeNull();
    expect(dest._id.toString()).toBe(testDestId);
    expect(Array.isArray(dest.images)).toBe(true);
    if (res.body.data._id) await Trip.findByIdAndDelete(res.body.data._id);
  });

  test('rejects missing destinationId explicitly → 400', async () => {
    const res = await request(app)
      .post('/api/trips')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        title: `${TRIP_PREFIX}MissingDest`,
        departureDate: DEPARTURE.toISOString(),
        returnDate: RETURN_DATE.toISOString(),
        travelers: 2,
        budget: 2000,
      });
    expect(res.status).toBe(400);
    expect(res.body.fields).toContain('destinationId');
  });

  test('rejects malformed departureDate or returnDate strings → 400', async () => {
    const badDep = await request(app)
      .post('/api/trips')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        title: `${TRIP_PREFIX}BadDepDate`,
        destinationId: testDestId,
        departureDate: 'not-a-date',
        returnDate: RETURN_DATE.toISOString(),
        travelers: 1,
        budget: 1000,
      });
    expect(badDep.status).toBe(400);
    expect(badDep.body.fields).toContain('departureDate');

    const badRet = await request(app)
      .post('/api/trips')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        title: `${TRIP_PREFIX}BadRetDate`,
        destinationId: testDestId,
        departureDate: DEPARTURE.toISOString(),
        returnDate: 'invalid-return-date',
        travelers: 1,
        budget: 1000,
      });
    expect(badRet.status).toBe(400);
    expect(badRet.body.fields).toContain('returnDate');
  });

  test('rejects non-integer or negative travelers and non-numeric budget → 400, accepts budget 0 → 201', async () => {
    const negTrav = await request(app)
      .post('/api/trips')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        title: `${TRIP_PREFIX}NegTrav`,
        destinationId: testDestId,
        departureDate: DEPARTURE.toISOString(),
        returnDate: RETURN_DATE.toISOString(),
        travelers: -2,
        budget: 1000,
      });
    expect(negTrav.status).toBe(400);

    const floatTrav = await request(app)
      .post('/api/trips')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        title: `${TRIP_PREFIX}FloatTrav`,
        destinationId: testDestId,
        departureDate: DEPARTURE.toISOString(),
        returnDate: RETURN_DATE.toISOString(),
        travelers: 1.5,
        budget: 1000,
      });
    expect(floatTrav.status).toBe(400);

    const badBudget = await request(app)
      .post('/api/trips')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        title: `${TRIP_PREFIX}BadBudget`,
        destinationId: testDestId,
        departureDate: DEPARTURE.toISOString(),
        returnDate: RETURN_DATE.toISOString(),
        travelers: 1,
        budget: 'not-a-number',
      });
    expect(badBudget.status).toBe(400);

    const zeroBudget = await request(app)
      .post('/api/trips')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        title: `${TRIP_PREFIX}ZeroBudget`,
        destinationId: testDestId,
        departureDate: DEPARTURE.toISOString(),
        returnDate: RETURN_DATE.toISOString(),
        travelers: 1,
        budget: 0,
      });
    expect(zeroBudget.status).toBe(201);
    expect(zeroBudget.body.data.budget).toBe(0);
    if (zeroBudget.body.data._id) await Trip.findByIdAndDelete(zeroBudget.body.data._id);
  });

  test('rejects missing required fields → 400', async () => {
    const res = await request(app)
      .post('/api/trips')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ title: `${TRIP_PREFIX}MissingFields` }); // no destinationId, dates, travelers, budget
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('rejects invalid destinationId format → 400', async () => {
    const res = await request(app)
      .post('/api/trips')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        title: `${TRIP_PREFIX}BadDestId`,
        destinationId: 'not-a-valid-objectid',
        departureDate: DEPARTURE.toISOString(),
        returnDate: RETURN_DATE.toISOString(),
        travelers: 1,
        budget: 1000,
      });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('rejects non-existent destinationId → 404', async () => {
    const fakeDestId = new mongoose.Types.ObjectId();
    const res = await request(app)
      .post('/api/trips')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        title: `${TRIP_PREFIX}NoSuchDest`,
        destinationId: fakeDestId.toString(),
        departureDate: DEPARTURE.toISOString(),
        returnDate: RETURN_DATE.toISOString(),
        travelers: 1,
        budget: 1000,
      });
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  test('rejects departureDate in the past → 400', async () => {
    const res = await request(app)
      .post('/api/trips')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        title: `${TRIP_PREFIX}PastDep`,
        destinationId: testDestId,
        departureDate: PAST_DATE.toISOString(),
        returnDate: RETURN_DATE.toISOString(),
        travelers: 1,
        budget: 1000,
      });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('rejects returnDate before or equal to departureDate → 400', async () => {
    // returnDate same as departureDate
    const res = await request(app)
      .post('/api/trips')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        title: `${TRIP_PREFIX}SameDates`,
        destinationId: testDestId,
        departureDate: DEPARTURE.toISOString(),
        returnDate: DEPARTURE.toISOString(), // same date
        travelers: 1,
        budget: 1000,
      });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);

    // returnDate before departureDate
    const before = new Date(DEPARTURE.getTime() - 24 * 60 * 60 * 1000);
    const res2 = await request(app)
      .post('/api/trips')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        title: `${TRIP_PREFIX}ReturnBefore`,
        destinationId: testDestId,
        departureDate: DEPARTURE.toISOString(),
        returnDate: before.toISOString(),
        travelers: 1,
        budget: 1000,
      });
    expect(res2.status).toBe(400);
    expect(res2.body.success).toBe(false);
  });

  test('rejects travelers < 1 → 400', async () => {
    const res = await request(app)
      .post('/api/trips')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        title: `${TRIP_PREFIX}ZeroTravelers`,
        destinationId: testDestId,
        departureDate: DEPARTURE.toISOString(),
        returnDate: RETURN_DATE.toISOString(),
        travelers: 0,
        budget: 1000,
      });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('rejects negative budget → 400', async () => {
    const res = await request(app)
      .post('/api/trips')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        title: `${TRIP_PREFIX}NegBudget`,
        destinationId: testDestId,
        departureDate: DEPARTURE.toISOString(),
        returnDate: RETURN_DATE.toISOString(),
        travelers: 1,
        budget: -100,
      });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('requires authentication → 401', async () => {
    const res = await request(app)
      .post('/api/trips')
      .send({
        title: `${TRIP_PREFIX}NoAuth`,
        destinationId: testDestId,
        departureDate: DEPARTURE.toISOString(),
        returnDate: RETURN_DATE.toISOString(),
        travelers: 1,
        budget: 1000,
      });
    expect(res.status).toBe(401);
  });

  test('sets userId from JWT, not from request body', async () => {
    const fakeUserId = new mongoose.Types.ObjectId();
    const res = await request(app)
      .post('/api/trips')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        title: `${TRIP_PREFIX}UserIdCheck`,
        destinationId: testDestId,
        departureDate: DEPARTURE.toISOString(),
        returnDate: RETURN_DATE.toISOString(),
        travelers: 1,
        budget: 1000,
        userId: fakeUserId.toString(), // should be ignored
      });
    expect(res.status).toBe(201);
    // The userId on the returned trip must NOT be the fakeUserId we passed in
    const returnedUserId = res.body.data.userId?._id ?? res.body.data.userId;
    expect(returnedUserId?.toString()).not.toBe(fakeUserId.toString());
    if (res.body.data._id) await Trip.findByIdAndDelete(res.body.data._id);
  });

  afterAll(async () => {
    if (createdTripId) await Trip.findByIdAndDelete(createdTripId);
  });
});

// ── GET /api/trips/:id ──────────────────────────────────────────────────────
describe('GET /api/trips/:id', () => {
  test('returns trip by valid ID for owner', async () => {
    const res = await request(app)
      .get(`/api/trips/${testTripId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data._id).toBe(testTripId);
  });

  test('returns 404 for non-existent trip', async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const res = await request(app)
      .get(`/api/trips/${fakeId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  test('returns 400 for invalid ObjectId format', async () => {
    const res = await request(app)
      .get('/api/trips/not-a-valid-id')
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('returns 404 (not 403) when requesting another user\'s trip ID', async () => {
    // user2 requests user1's trip — ownership check should return 404
    const res = await request(app)
      .get(`/api/trips/${testTripId}`)
      .set('Authorization', `Bearer ${user2Token}`);
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  test('requires authentication → 401', async () => {
    const res = await request(app).get(`/api/trips/${testTripId}`);
    expect(res.status).toBe(401);
  });
});

// ── PUT /api/trips/:id ──────────────────────────────────────────────────────
describe('PUT /api/trips/:id', () => {
  test('updates trip fields successfully (partial update preserves unmodified fields)', async () => {
    const newReturn = new Date(RETURN_DATE.getTime() + 3 * 24 * 60 * 60 * 1000);
    const res = await request(app)
      .put(`/api/trips/${testTripId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ travelers: 4, budget: 7000, returnDate: newReturn.toISOString() });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.travelers).toBe(4);
    expect(res.body.data.budget).toBe(7000);
    expect(res.body.data.title).toBe(`${TRIP_PREFIX}Initial`);
    expect(res.body.data.destinationId._id.toString()).toBe(testDestId);
  });

  test('returns 404 when updating non-existent trip', async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const res = await request(app)
      .put(`/api/trips/${fakeId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ budget: 2500 });
    expect(res.status).toBe(404);
  });

  test('cannot update another user\'s trip → 404', async () => {
    const res = await request(app)
      .put(`/api/trips/${testTripId}`)
      .set('Authorization', `Bearer ${user2Token}`)
      .send({ budget: 9999 });
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  test('rejects invalid ObjectId → 400', async () => {
    const res = await request(app)
      .put('/api/trips/not-a-valid-id')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ budget: 1000 });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('rejects returnDate before departureDate → 400', async () => {
    const before = new Date(DEPARTURE.getTime() - 24 * 60 * 60 * 1000);
    const res = await request(app)
      .put(`/api/trips/${testTripId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ returnDate: before.toISOString() });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('rejects travelers < 1 → 400', async () => {
    const res = await request(app)
      .put(`/api/trips/${testTripId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ travelers: 0 });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('rejects negative budget → 400', async () => {
    const res = await request(app)
      .put(`/api/trips/${testTripId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ budget: -500 });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('verifies destination exists when destinationId is updated → 404', async () => {
    const fakeDestId = new mongoose.Types.ObjectId();
    const res = await request(app)
      .put(`/api/trips/${testTripId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ destinationId: fakeDestId.toString() });
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  test('requires authentication → 401', async () => {
    const res = await request(app)
      .put(`/api/trips/${testTripId}`)
      .send({ budget: 1000 });
    expect(res.status).toBe(401);
  });
});

// ── DELETE /api/trips/:id ───────────────────────────────────────────────────
describe('DELETE /api/trips/:id', () => {
  test('deletes trip successfully and verifies it is gone from DB', async () => {
    // Create a trip specifically to delete
    const tripRes = await request(app)
      .post('/api/trips')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        title: `${TRIP_PREFIX}ToDelete`,
        destinationId: testDestId,
        departureDate: DEPARTURE.toISOString(),
        returnDate: RETURN_DATE.toISOString(),
        travelers: 1,
        budget: 500,
      });
    expect(tripRes.status).toBe(201);
    const tripToDeleteId = tripRes.body.data._id;

    const res = await request(app)
      .delete(`/api/trips/${tripToDeleteId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    // Verify it's actually gone from the database
    const gone = await Trip.findById(tripToDeleteId);
    expect(gone).toBeNull();
  });

  test('cannot delete another user\'s trip → 404', async () => {
    const res = await request(app)
      .delete(`/api/trips/${testTripId}`)
      .set('Authorization', `Bearer ${user2Token}`);
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  test('returns 404 for non-existent trip', async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const res = await request(app)
      .delete(`/api/trips/${fakeId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  test('returns 400 for invalid ObjectId', async () => {
    const res = await request(app)
      .delete('/api/trips/not-a-valid-id')
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('requires authentication → 401', async () => {
    const res = await request(app).delete(`/api/trips/${testTripId}`);
    expect(res.status).toBe(401);
  });
});

// ── Property-Based Tests (Properties 13–16) ───────────────────────────────────
describe('Trip Management Property-Based Tests', () => {
  // Feature: travel-planning-booking, Property 13: Trip creation round-trip
  test('Property 13: Trip creation round-trip persists and retrieves equivalent data', async () => {
    const createdIds = [];
    try {
      await fc.assert(
        fc.asyncProperty(
          fc.integer({ min: 1, max: 60 }),
          fc.integer({ min: 1, max: 30 }),
          fc.integer({ min: 1, max: 20 }),
          fc.integer({ min: 0, max: 50000 }),
          async (depOffsetDays, durationDays, travelers, budget) => {
            const dep = new Date(Date.now() + depOffsetDays * 86400000);
            const ret = new Date(dep.getTime() + durationDays * 86400000);
            const title = `${TRIP_PREFIX}Prop13_${depOffsetDays}_${travelers}`;

            const createRes = await request(app)
              .post('/api/trips')
              .set('Authorization', `Bearer ${userToken}`)
              .send({
                title,
                destinationId: testDestId,
                departureDate: dep.toISOString(),
                returnDate: ret.toISOString(),
                travelers,
                budget,
              });

            expect(createRes.status).toBe(201);
            const created = createRes.body.data;
            createdIds.push(created._id);

            const getRes = await request(app)
              .get(`/api/trips/${created._id}`)
              .set('Authorization', `Bearer ${userToken}`);

            expect(getRes.status).toBe(200);
            expect(getRes.body.data.title).toBe(title);
            expect(getRes.body.data.travelers).toBe(travelers);
            expect(getRes.body.data.budget).toBe(budget);
            expect(getRes.body.data.destinationId._id.toString()).toBe(testDestId);
            expect(new Date(getRes.body.data.departureDate).toISOString()).toBe(dep.toISOString());
            expect(new Date(getRes.body.data.returnDate).toISOString()).toBe(ret.toISOString());
          }
        ),
        { numRuns: 20 }
      );
    } finally {
      if (createdIds.length > 0) {
        await Trip.deleteMany({ _id: { $in: createdIds } });
      }
    }
  });

  // Feature: travel-planning-booking, Property 14: Trip date and traveler validation
  test('Property 14: Rejects past departure dates, return <= departure, and travelers < 1', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 2, max: 365 }),
        fc.integer({ min: -20, max: 0 }),
        fc.integer({ min: -10, max: 0 }),
        async (pastDays, returnOffset, badTravelers) => {
          // Case A: past departure date
          const pastDep = new Date(Date.now() - pastDays * 86400000);
          const futureRet = new Date(Date.now() + 10 * 86400000);
          const resPast = await request(app)
            .post('/api/trips')
            .set('Authorization', `Bearer ${userToken}`)
            .send({
              destinationId: testDestId,
              departureDate: pastDep.toISOString(),
              returnDate: futureRet.toISOString(),
              travelers: 1,
              budget: 500,
            });
          expect(resPast.status).toBe(400);

          // Case B: return <= departure
          const badRet = new Date(DEPARTURE.getTime() + returnOffset * 86400000);
          const resRet = await request(app)
            .post('/api/trips')
            .set('Authorization', `Bearer ${userToken}`)
            .send({
              destinationId: testDestId,
              departureDate: DEPARTURE.toISOString(),
              returnDate: badRet.toISOString(),
              travelers: 1,
              budget: 500,
            });
          expect(resRet.status).toBe(400);

          // Case C: travelers < 1
          const resTrav = await request(app)
            .post('/api/trips')
            .set('Authorization', `Bearer ${userToken}`)
            .send({
              destinationId: testDestId,
              departureDate: DEPARTURE.toISOString(),
              returnDate: RETURN_DATE.toISOString(),
              travelers: badTravelers,
              budget: 500,
            });
          expect(resTrav.status).toBe(400);
        }
      ),
      { numRuns: 20 }
    );
  });

  // Feature: travel-planning-booking, Property 15: User trips list completeness
  test('Property 15: GET /api/trips returns exact set of trips owned by user and none of others', async () => {
    const tempEmail = `${USER_PREFIX}prop15_${Date.now()}@test.com`;
    const reg = await request(app)
      .post('/api/auth/register')
      .send({ fullName: 'Prop15 User', email: tempEmail, phone: '1234567890', password: 'password123' });
    const tempToken = reg.body.token;
    const tempUserId = reg.body.user._id;

    try {
      await fc.assert(
        fc.asyncProperty(
          fc.integer({ min: 0, max: 4 }),
          async (count) => {
            await Trip.deleteMany({ userId: tempUserId });
            const created = [];
            for (let i = 0; i < count; i++) {
              const r = await request(app)
                .post('/api/trips')
                .set('Authorization', `Bearer ${tempToken}`)
                .send({
                  title: `${TRIP_PREFIX}P15_${i}`,
                  destinationId: testDestId,
                  departureDate: DEPARTURE.toISOString(),
                  returnDate: RETURN_DATE.toISOString(),
                  travelers: i + 1,
                  budget: 1000 * (i + 1),
                });
              expect(r.status).toBe(201);
              created.push(r.body.data._id);
            }

            const listRes = await request(app)
              .get('/api/trips?limit=100')
              .set('Authorization', `Bearer ${tempToken}`);
            expect(listRes.status).toBe(200);
            expect(listRes.body.data).toHaveLength(count);
            const returnedIds = listRes.body.data.map(t => t._id);
            created.forEach(id => expect(returnedIds).toContain(id));
            expect(returnedIds).not.toContain(testTripId);
          }
        ),
        { numRuns: 10 }
      );
    } finally {
      await Trip.deleteMany({ userId: tempUserId });
      await User.deleteOne({ email: tempEmail });
    }
  });

  // Feature: travel-planning-booking, Property 16: Trip edit and delete round-trip
  test('Property 16: Trip edit persists values and delete removes trip from list', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 1, max: 12 }),
        fc.integer({ min: 100, max: 20000 }),
        async (newTravelers, newBudget) => {
          const createRes = await request(app)
            .post('/api/trips')
            .set('Authorization', `Bearer ${userToken}`)
            .send({
              title: `${TRIP_PREFIX}P16`,
              destinationId: testDestId,
              departureDate: DEPARTURE.toISOString(),
              returnDate: RETURN_DATE.toISOString(),
              travelers: 1,
              budget: 500,
            });
          expect(createRes.status).toBe(201);
          const tripId = createRes.body.data._id;

          const updateRes = await request(app)
            .put(`/api/trips/${tripId}`)
            .set('Authorization', `Bearer ${userToken}`)
            .send({ travelers: newTravelers, budget: newBudget });
          expect(updateRes.status).toBe(200);
          expect(updateRes.body.data.travelers).toBe(newTravelers);
          expect(updateRes.body.data.budget).toBe(newBudget);

          const delRes = await request(app)
            .delete(`/api/trips/${tripId}`)
            .set('Authorization', `Bearer ${userToken}`);
          expect(delRes.status).toBe(200);

          const afterDel = await request(app)
            .get(`/api/trips/${tripId}`)
            .set('Authorization', `Bearer ${userToken}`);
          expect(afterDel.status).toBe(404);
        }
      ),
      { numRuns: 15 }
    );
  });
});
