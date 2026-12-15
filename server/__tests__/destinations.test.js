/**
 * Destination API integration tests
 * Requirements: 3.1–3.6, 14.3, 14.8
 */
process.env.NODE_ENV = 'test';

const request = require('supertest');
const mongoose = require('mongoose');
const fc = require('fast-check');
const app = require('../server');
const Destination = require('../src/models/Destination');
const Hotel = require('../src/models/Hotel');
const Transportation = require('../src/models/Transportation');
const User = require('../src/models/User');

jest.setTimeout(60000);

let adminToken;
let userToken;
let testDestId;

const TEST_PREFIX = 'jest_dest_';

beforeAll(async () => {
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(process.env.MONGO_URI);
  }

  // Create admin user
  const adminEmail = `${TEST_PREFIX}admin_${Date.now()}@test.com`;
  await User.create({ fullName: 'Test Admin', email: adminEmail, phone: '1234567890', password: 'adminpass1', role: 'admin' });
  const adminRes = await request(app).post('/api/auth/login').send({ email: adminEmail, password: 'adminpass1' });
  adminToken = adminRes.body.token;

  // Create regular user
  const userEmail = `${TEST_PREFIX}user_${Date.now()}@test.com`;
  const userRes = await request(app).post('/api/auth/register').send({ fullName: 'Test User', email: userEmail, phone: '1234567890', password: 'userpass1' });
  userToken = userRes.body.token;

  // Create a test destination
  const dest = await Destination.create({ name: 'Test City', description: 'A test destination for integration tests', country: 'Testland', estimatedCost: 1000, activities: ['hiking', 'beach'], attractions: ['Big Rock', 'Blue Lake'] });
  testDestId = dest._id.toString();
});

afterAll(async () => {
  // Only clean up records created by THIS test suite (names starting with
  // "Test City", "Test New Dest", "Test Delete Me", "Test Empty Dest" and
  // any hotel that belongs to those destinations). Using the shared Test*
  // prefix but scoping by pattern to avoid removing records owned by the
  // hotels test suite (which uses a timestamp-based JH_* prefix).
  await Hotel.deleteMany({ name: { $regex: '^Test' } });
  await Destination.deleteMany({ name: { $regex: '^Test' } });
  await User.deleteMany({ email: { $regex: `^${TEST_PREFIX}` } });
  if (mongoose.connection.readyState === 1) await mongoose.disconnect();
});

// ── GET all destinations ───────────────────────────────────────────────────
describe('GET /api/destinations', () => {
  test('returns destinations list with success true', async () => {
    const res = await request(app).get('/api/destinations');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.pagination).toBeDefined();
  });

  test('returns destinations matching search query', async () => {
    const res = await request(app).get('/api/destinations?q=Test City');
    expect(res.status).toBe(200);
    expect(res.body.data.some(d => d.name.includes('Test City'))).toBe(true);
  });

  test('returns empty array for unmatched search query', async () => {
    const res = await request(app).get('/api/destinations?q=xyznonexistent99999');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(0);
  });

  test('filters by minCost and maxCost', async () => {
    const res = await request(app).get('/api/destinations?minCost=900&maxCost=1100');
    expect(res.status).toBe(200);
    res.body.data.forEach(d => {
      expect(d.estimatedCost).toBeGreaterThanOrEqual(900);
      expect(d.estimatedCost).toBeLessThanOrEqual(1100);
    });
  });

  test('filters by activity', async () => {
    const res = await request(app).get('/api/destinations?activity=hiking');
    expect(res.status).toBe(200);
    res.body.data.forEach(d => expect(d.activities).toContain('hiking'));
  });

  test('pagination returns correct page', async () => {
    const res = await request(app).get('/api/destinations?page=1&limit=3');
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeLessThanOrEqual(3);
    expect(res.body.pagination.limit).toBe(3);
  });
});

// ── GET destination by ID ──────────────────────────────────────────────────
describe('GET /api/destinations/:id', () => {
  test('returns destination by valid ID', async () => {
    const res = await request(app).get(`/api/destinations/${testDestId}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data._id).toBe(testDestId);
    expect(res.body.data.name).toBe('Test City');
  });

  test('returns 404 for non-existent ID', async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const res = await request(app).get(`/api/destinations/${fakeId}`);
    expect(res.status).toBe(404);
  });

  test('handles invalid ID format gracefully', async () => {
    const res = await request(app).get('/api/destinations/not-a-valid-id');
    expect(res.status).toBeGreaterThanOrEqual(400);
  });
});

// ── POST create destination (admin) ──────────────────────────────────────
describe('POST /api/destinations', () => {
  let createdId;

  test('admin can create a destination', async () => {
    const res = await request(app)
      .post('/api/destinations')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Test New Dest', description: 'A brand new test destination', country: 'NewLand', estimatedCost: 2000, activities: ['sightseeing'], attractions: ['Tower'] });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBe('Test New Dest');
    createdId = res.body.data._id;
  });

  test('regular user cannot create a destination', async () => {
    const res = await request(app)
      .post('/api/destinations')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'Test Unauthorized', description: 'Should fail', country: 'Nope', estimatedCost: 100 });
    expect(res.status).toBe(403);
  });

  test('unauthenticated request cannot create a destination', async () => {
    const res = await request(app)
      .post('/api/destinations')
      .send({ name: 'Test No Auth', description: 'No auth', country: 'Nope', estimatedCost: 100 });
    expect(res.status).toBe(401);
  });

  test('rejects missing required fields', async () => {
    const res = await request(app)
      .post('/api/destinations')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Test Missing' }); // missing description, country, estimatedCost
    expect(res.status).toBe(400);
  });

  afterAll(async () => {
    if (createdId) await Destination.findByIdAndDelete(createdId);
  });
});

// ── PUT update destination (admin) ────────────────────────────────────────
describe('PUT /api/destinations/:id', () => {
  test('admin can update a destination', async () => {
    const res = await request(app)
      .put(`/api/destinations/${testDestId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Test City Updated', description: 'Updated desc', country: 'Testland', estimatedCost: 1200 });
    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe('Test City Updated');
    expect(res.body.data.estimatedCost).toBe(1200);
  });

  test('regular user cannot update a destination', async () => {
    const res = await request(app)
      .put(`/api/destinations/${testDestId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'Hacked' });
    expect(res.status).toBe(403);
  });
});

// ── DELETE destination (admin, with cascade) ──────────────────────────────
describe('DELETE /api/destinations/:id', () => {
  test('admin can delete a destination and cascades to hotels', async () => {
    // Create a destination with an attached hotel
    const dest = await Destination.create({ name: 'Test Delete Me', description: 'To be deleted', country: 'Gone', estimatedCost: 500 });
    const hotel = await Hotel.create({ name: 'Test Delete Hotel', destinationId: dest._id, pricePerNight: 100 });

    const res = await request(app)
      .delete(`/api/destinations/${dest._id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    // Hotel should also be gone (cascade)
    const orphanHotel = await Hotel.findById(hotel._id);
    expect(orphanHotel).toBeNull();
  });

  test('returns 404 for non-existent destination', async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const res = await request(app)
      .delete(`/api/destinations/${fakeId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(404);
  });

  test('regular user cannot delete a destination', async () => {
    const res = await request(app)
      .delete(`/api/destinations/${testDestId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(403);
  });
});

// ── Property-Based Destination Tests (Properties 11, 12, 35, 36) ──────────────
describe('Property-based destination tests', () => {
  // Feature: travel-planning-booking, Property 11: Destination search returns only matching results
  // Feature: travel-planning-booking, Property 12: Destination display includes all required fields
  test('Properties 11 & 12: Search/filter returns only matching destinations with required fields', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 500, max: 1500 }),
        fc.integer({ min: 1500, max: 4000 }),
        async (minCost, maxCost) => {
          const res = await request(app)
            .get(`/api/destinations?q=Test&minCost=${minCost}&maxCost=${maxCost}&limit=50`);
          expect(res.status).toBe(200);
          res.body.data.forEach((d) => {
            const matchesQ =
              d.name.toLowerCase().includes('test') ||
              d.description.toLowerCase().includes('test');
            expect(matchesQ).toBe(true);
            expect(d.estimatedCost).toBeGreaterThanOrEqual(minCost);
            expect(d.estimatedCost).toBeLessThanOrEqual(maxCost);
            expect(d.name).toBeTruthy();
            expect(d.description).toBeTruthy();
            expect(Array.isArray(d.images)).toBe(true);
            expect(Array.isArray(d.attractions)).toBe(true);
            expect(Array.isArray(d.activities)).toBe(true);
          });
        }
      ),
      { numRuns: 15 }
    );
  });

  // Feature: travel-planning-booking, Property 35: Admin CRUD round-trip for content entities
  // Feature: travel-planning-booking, Property 36: Cascade delete on destination removal
  test('Properties 35 & 36: Admin destination CRUD round-trips and delete cascades to linked hotels & transport', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 300, max: 5000 }),
        async (cost) => {
          const name = `TestPBT_${Date.now()}_${cost}`;
          const createRes = await request(app)
            .post('/api/destinations')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({
              name,
              description: 'PBT destination',
              country: 'Testland',
              estimatedCost: cost,
              activities: ['hiking'],
              attractions: ['Peak'],
            });
          expect(createRes.status).toBe(201);
          const dId = createRes.body.data._id;

          const h = await Hotel.create({
            name: `TestPBT_H_${Date.now()}`,
            destinationId: dId,
            pricePerNight: 120,
          });
          const t = await Transportation.create({
            type: 'bus',
            carrierName: `TestPBT_T_${Date.now()}`,
            origin: 'Origin',
            destination: name,
            departureTime: new Date(Date.now() + 86400000),
            arrivalTime: new Date(Date.now() + 90000000),
            pricePerPerson: 40,
            destinationId: dId,
          });

          const updRes = await request(app)
            .put(`/api/destinations/${dId}`)
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ estimatedCost: cost + 100 });
          expect(updRes.status).toBe(200);
          expect(updRes.body.data.estimatedCost).toBe(cost + 100);

          const delRes = await request(app)
            .delete(`/api/destinations/${dId}`)
            .set('Authorization', `Bearer ${adminToken}`);
          expect(delRes.status).toBe(200);

          expect(await Destination.findById(dId)).toBeNull();
          expect(await Hotel.findById(h._id)).toBeNull();
          expect(await Transportation.findById(t._id)).toBeNull();
        }
      ),
      { numRuns: 5 }
    );
  });
});
