/**
 * Itinerary API integration and property-based tests
 * Requirements: 7.1–7.6
 *
 * Property 22: Itinerary activities stored and ordered correctly
 * Property 23: Activity edit and delete round-trip
 * Validates: Requirements 7.2, 7.3, 7.4, 7.5
 */
process.env.NODE_ENV = 'test';

const request = require('supertest');
const mongoose = require('mongoose');
const fc = require('fast-check');
const app = require('../server');
const Destination = require('../src/models/Destination');
const Trip = require('../src/models/Trip');
const Itinerary = require('../src/models/Itinerary');
const User = require('../src/models/User');

jest.setTimeout(60000);

let userToken;
let user2Token;
let testDestId;
let testTripId;
let emptyTripId;

const TS = Date.now();
const USER_PREFIX = `jitn_${TS}_`;
const DEST_PREFIX = `JItnDest_${TS}_`;
const TRIP_PREFIX = `JItnTrip_${TS}_`;

const DEPARTURE = new Date(Date.now() + 20 * 24 * 60 * 60 * 1000);
const RETURN_DATE = new Date(Date.now() + 27 * 24 * 60 * 60 * 1000);

beforeAll(async () => {
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(process.env.MONGO_URI);
  }

  const userRes = await request(app)
    .post('/api/auth/register')
    .send({
      fullName: 'Itinerary User',
      email: `${USER_PREFIX}u1@test.com`,
      phone: '1234567890',
      password: 'password123',
    });
  userToken = userRes.body.token;

  const user2Res = await request(app)
    .post('/api/auth/register')
    .send({
      fullName: 'Itinerary User 2',
      email: `${USER_PREFIX}u2@test.com`,
      phone: '0987654321',
      password: 'password123',
    });
  user2Token = user2Res.body.token;

  const dest = await Destination.create({
    name: `${DEST_PREFIX}Rome`,
    description: 'Destination for itinerary tests',
    country: 'Italy',
    estimatedCost: 2200,
  });
  testDestId = dest._id.toString();

  const tripRes = await request(app)
    .post('/api/trips')
    .set('Authorization', `Bearer ${userToken}`)
    .send({
      title: `${TRIP_PREFIX}Main`,
      destinationId: testDestId,
      departureDate: DEPARTURE.toISOString(),
      returnDate: RETURN_DATE.toISOString(),
      travelers: 2,
      budget: 3500,
    });
  testTripId = tripRes.body.data._id;

  const emptyTripRes = await request(app)
    .post('/api/trips')
    .set('Authorization', `Bearer ${userToken}`)
    .send({
      title: `${TRIP_PREFIX}Empty`,
      destinationId: testDestId,
      departureDate: DEPARTURE.toISOString(),
      returnDate: RETURN_DATE.toISOString(),
      travelers: 1,
      budget: 1200,
    });
  emptyTripId = emptyTripRes.body.data._id;
});

afterAll(async () => {
  const tripIds = [testTripId, emptyTripId].filter(Boolean);
  if (tripIds.length > 0) {
    await Itinerary.deleteMany({ tripId: { $in: tripIds } });
  }
  await Trip.deleteMany({ title: { $regex: `^${TRIP_PREFIX}` } });
  await Destination.deleteMany({ name: { $regex: `^${DEST_PREFIX}` } });
  await User.deleteMany({ email: { $regex: `^${USER_PREFIX}` } });
  if (mongoose.connection.readyState === 1) await mongoose.disconnect();
});

// ── POST /api/itineraries ───────────────────────────────────────────────────
describe('POST /api/itineraries', () => {
  let createdItinId;

  test('creates an itinerary for an owned trip with activities sorted by day ascending → 201', async () => {
    const res = await request(app)
      .post('/api/itineraries')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        tripId: testTripId,
        activities: [
          { day: 3, startTime: '11:00', title: 'Colosseum Tour', description: 'Guided tour' },
          { day: 1, startTime: '15:00', title: 'Hotel Check-in', description: 'Settle in' },
          { day: 1, startTime: '09:30', title: 'Airport Arrival' },
        ],
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.tripId.toString()).toBe(testTripId);
    expect(res.body.data.activities).toHaveLength(3);
    expect(res.body.data.activities.map(a => `${a.day}:${a.startTime}`)).toEqual([
      '1:09:30',
      '1:15:00',
      '3:11:00',
    ]);
    createdItinId = res.body.data._id;
  });

  test('rejects duplicate itinerary for same trip → 409', async () => {
    const res = await request(app)
      .post('/api/itineraries')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tripId: testTripId });
    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  test('rejects missing tripId → 400', async () => {
    const res = await request(app)
      .post('/api/itineraries')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ activities: [] });
    expect(res.status).toBe(400);
    expect(res.body.fields).toContain('tripId');
  });

  test('rejects invalid tripId format → 400', async () => {
    const res = await request(app)
      .post('/api/itineraries')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tripId: 'invalid-trip-id' });
    expect(res.status).toBe(400);
  });

  test('rejects non-existent tripId → 404', async () => {
    const fakeTripId = new mongoose.Types.ObjectId();
    const res = await request(app)
      .post('/api/itineraries')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tripId: fakeTripId.toString() });
    expect(res.status).toBe(404);
  });

  test('rejects creating itinerary for another user\'s trip → 404', async () => {
    const res = await request(app)
      .post('/api/itineraries')
      .set('Authorization', `Bearer ${user2Token}`)
      .send({ tripId: emptyTripId });
    expect(res.status).toBe(404);
  });

  test('rejects invalid activity data inside initial activities → 400', async () => {
    const badDay = await request(app)
      .post('/api/itineraries')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        tripId: emptyTripId,
        activities: [{ day: 0, startTime: '09:00', title: 'Bad Day' }],
      });
    expect(badDay.status).toBe(400);

    const badTime = await request(app)
      .post('/api/itineraries')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        tripId: emptyTripId,
        activities: [{ day: 1, startTime: '25:99', title: 'Bad Time' }],
      });
    expect(badTime.status).toBe(400);

    const missingTitle = await request(app)
      .post('/api/itineraries')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        tripId: emptyTripId,
        activities: [{ day: 1, startTime: '10:00', title: '   ' }],
      });
    expect(missingTitle.status).toBe(400);
  });

  test('requires authentication → 401', async () => {
    const res = await request(app)
      .post('/api/itineraries')
      .send({ tripId: emptyTripId });
    expect(res.status).toBe(401);
  });

  afterAll(async () => {
    if (createdItinId) await Itinerary.findByIdAndDelete(createdItinId);
  });
});

// ── GET /api/itineraries/:tripId ────────────────────────────────────────────
describe('GET /api/itineraries/:tripId', () => {
  let itinId;

  beforeAll(async () => {
    const created = await Itinerary.create({
      tripId: testTripId,
      userId: (await Trip.findById(testTripId)).userId,
      activities: [
        { day: 2, startTime: '14:00', title: 'Vatican Museums' },
        { day: 1, startTime: '10:00', title: 'Trevi Fountain' },
      ],
    });
    itinId = created._id;
  });

  afterAll(async () => {
    if (itinId) await Itinerary.findByIdAndDelete(itinId);
  });

  test('retrieves itinerary for owned trip with activities sorted by day ascending', async () => {
    const res = await request(app)
      .get(`/api/itineraries/${testTripId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.activities.map(a => a.day)).toEqual([1, 2]);
    expect(res.body.trip).toBeDefined();
  });

  test('returns empty activities list when owned trip has no itinerary document yet', async () => {
    const res = await request(app)
      .get(`/api/itineraries/${emptyTripId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.activities).toEqual([]);
  });

  test('rejects invalid tripId format → 400', async () => {
    const res = await request(app)
      .get('/api/itineraries/not-valid-id')
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(400);
  });

  test('returns 404 for non-existent tripId', async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const res = await request(app)
      .get(`/api/itineraries/${fakeId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(404);
  });

  test('rejects non-owner user accessing another user\'s itinerary → 404', async () => {
    const res = await request(app)
      .get(`/api/itineraries/${testTripId}`)
      .set('Authorization', `Bearer ${user2Token}`);
    expect(res.status).toBe(404);
  });

  test('requires authentication → 401', async () => {
    const res = await request(app).get(`/api/itineraries/${testTripId}`);
    expect(res.status).toBe(401);
  });
});

// ── Activity CRUD & PUT/DELETE /api/itineraries/:id ─────────────────────────
describe('Itinerary Activity CRUD & PUT/DELETE endpoints', () => {
  let activityId;
  let itineraryId;

  afterAll(async () => {
    await Itinerary.deleteMany({ tripId: testTripId });
  });

  test('POST /api/itineraries/:tripId/activities adds activity (auto-creates itinerary if missing)', async () => {
    const res = await request(app)
      .post(`/api/itineraries/${testTripId}/activities`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        day: 2,
        startTime: '10:30',
        title: 'Pantheon Visit',
        description: 'Morning architectural walk',
        date: DEPARTURE.toISOString(),
      });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.activity.title).toBe('Pantheon Visit');
    expect(res.body.activity.date).toBeDefined();
    activityId = res.body.activity._id;
    itineraryId = res.body.data._id;
  });

  test('POST /api/itineraries/:tripId/activities rejects invalid fields and non-owner', async () => {
    const invalid = await request(app)
      .post(`/api/itineraries/${testTripId}/activities`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ day: 0, startTime: 'bad', title: '' });
    expect(invalid.status).toBe(400);

    const nonOwner = await request(app)
      .post(`/api/itineraries/${testTripId}/activities`)
      .set('Authorization', `Bearer ${user2Token}`)
      .send({ day: 1, startTime: '09:00', title: 'Hijack' });
    expect(nonOwner.status).toBe(404);
  });

  test('PUT /api/itineraries/activities/:id updates activity and persists in MongoDB', async () => {
    const res = await request(app)
      .put(`/api/itineraries/activities/${activityId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ day: 1, startTime: '08:45', title: 'Pantheon Early Visit' });
    expect(res.status).toBe(200);
    expect(res.body.activity.day).toBe(1);
    expect(res.body.activity.startTime).toBe('08:45');
    expect(res.body.activity.title).toBe('Pantheon Early Visit');

    const dbItin = await Itinerary.findById(itineraryId);
    expect(dbItin.activities.id(activityId).title).toBe('Pantheon Early Visit');
  });

  test('PUT /api/itineraries/:id works for both activity ID and itinerary ID, and rejects non-owner', async () => {
    // Update via activity ID
    const viaAct = await request(app)
      .put(`/api/itineraries/${activityId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ description: 'Updated via /api/itineraries/:id' });
    expect(viaAct.status).toBe(200);
    expect(viaAct.body.activity.description).toBe('Updated via /api/itineraries/:id');

    // Append via itinerary ID
    const viaItin = await request(app)
      .put(`/api/itineraries/${itineraryId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ day: 3, startTime: '18:00', title: 'Trastevere Dinner' });
    expect(viaItin.status).toBe(200);
    expect(viaItin.body.data.activities).toHaveLength(2);

    // Non-owner rejection
    const nonOwner = await request(app)
      .put(`/api/itineraries/${itineraryId}`)
      .set('Authorization', `Bearer ${user2Token}`)
      .send({ day: 1, startTime: '12:00', title: 'Unauthorized' });
    expect(nonOwner.status).toBe(404);

    // Invalid ID
    const badId = await request(app)
      .put('/api/itineraries/not-valid-id')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ title: 'Bad' });
    expect(badId.status).toBe(400);
  });

  test('DELETE /api/itineraries/activities/:id removes activity from MongoDB and rejects non-owner', async () => {
    const nonOwner = await request(app)
      .delete(`/api/itineraries/activities/${activityId}`)
      .set('Authorization', `Bearer ${user2Token}`);
    expect(nonOwner.status).toBe(404);

    const res = await request(app)
      .delete(`/api/itineraries/activities/${activityId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.activities.some(a => a._id === activityId)).toBe(false);
  });

  test('DELETE /api/itineraries/:id deletes itinerary and rejects invalid/non-owner/unauth', async () => {
    const unauth = await request(app).delete(`/api/itineraries/${itineraryId}`);
    expect(unauth.status).toBe(401);

    const badId = await request(app)
      .delete('/api/itineraries/invalid-id')
      .set('Authorization', `Bearer ${userToken}`);
    expect(badId.status).toBe(400);

    const nonOwner = await request(app)
      .delete(`/api/itineraries/${itineraryId}`)
      .set('Authorization', `Bearer ${user2Token}`);
    expect(nonOwner.status).toBe(404);

    const res = await request(app)
      .delete(`/api/itineraries/${itineraryId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);

    const gone = await Itinerary.findById(itineraryId);
    expect(gone).toBeNull();
  });
});

// ── Property-Based Tests (Properties 22–23) ───────────────────────────────────
describe('Itinerary Property-Based Tests', () => {
  afterEach(async () => {
    await Itinerary.deleteMany({ tripId: emptyTripId });
  });

  // Feature: travel-planning-booking, Property 22: Itinerary activities stored and ordered correctly
  test('Property 22: Activities added in arbitrary day order are retrieved sorted by day ascending', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(
          fc.record({
            day: fc.integer({ min: 1, max: 14 }),
            hour: fc.integer({ min: 0, max: 23 }),
            minute: fc.integer({ min: 0, max: 59 }),
            title: fc.stringMatching(/^[A-Za-z0-9 ]{3,20}$/).filter(s => s.trim().length >= 3),
            description: fc.stringMatching(/^[A-Za-z0-9 ]{0,30}$/),
          }),
          { minLength: 1, maxLength: 6 }
        ),
        async (items) => {
          await Itinerary.deleteMany({ tripId: emptyTripId });

          for (const item of items) {
            const hh = String(item.hour).padStart(2, '0');
            const mm = String(item.minute).padStart(2, '0');
            const addRes = await request(app)
              .post(`/api/itineraries/${emptyTripId}/activities`)
              .set('Authorization', `Bearer ${userToken}`)
              .send({
                day: item.day,
                startTime: `${hh}:${mm}`,
                title: item.title,
                description: item.description,
              });
            expect(addRes.status).toBe(201);
          }

          const getRes = await request(app)
            .get(`/api/itineraries/${emptyTripId}`)
            .set('Authorization', `Bearer ${userToken}`);
          expect(getRes.status).toBe(200);

          const returned = getRes.body.data.activities;
          expect(returned).toHaveLength(items.length);

          for (let i = 1; i < returned.length; i++) {
            expect(returned[i].day).toBeGreaterThanOrEqual(returned[i - 1].day);
          }
        }
      ),
      { numRuns: 15 }
    );
  });

  // Feature: travel-planning-booking, Property 23: Activity edit and delete round-trip
  test('Property 23: Editing an activity persists new values and deleting removes it', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 1, max: 10 }),
        fc.integer({ min: 0, max: 23 }),
        fc.stringMatching(/^[A-Za-z0-9 ]{3,20}$/).filter(s => s.trim().length >= 3),
        async (newDay, newHour, newTitle) => {
          await Itinerary.deleteMany({ tripId: emptyTripId });
          const newTime = `${String(newHour).padStart(2, '0')}:30`;

          const addRes = await request(app)
            .post(`/api/itineraries/${emptyTripId}/activities`)
            .set('Authorization', `Bearer ${userToken}`)
            .send({ day: 1, startTime: '09:00', title: 'Initial Activity', description: 'Init' });
          expect(addRes.status).toBe(201);
          const actId = addRes.body.activity._id;

          const editRes = await request(app)
            .put(`/api/itineraries/activities/${actId}`)
            .set('Authorization', `Bearer ${userToken}`)
            .send({ day: newDay, startTime: newTime, title: newTitle.trim() });
          expect(editRes.status).toBe(200);
          expect(editRes.body.activity.day).toBe(newDay);
          expect(editRes.body.activity.startTime).toBe(newTime);
          expect(editRes.body.activity.title).toBe(newTitle.trim());

          const delRes = await request(app)
            .delete(`/api/itineraries/activities/${actId}`)
            .set('Authorization', `Bearer ${userToken}`);
          expect(delRes.status).toBe(200);

          const getRes = await request(app)
            .get(`/api/itineraries/${emptyTripId}`)
            .set('Authorization', `Bearer ${userToken}`);
          expect(getRes.status).toBe(200);
          expect(getRes.body.data.activities).toHaveLength(0);
        }
      ),
      { numRuns: 15 }
    );
  });
});
