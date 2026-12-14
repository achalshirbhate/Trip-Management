/**
 * Transportation API integration tests
 * Requirements: 5.2, 14.5
 */
process.env.NODE_ENV = 'test';

const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');
const Transportation = require('../src/models/Transportation');
const User = require('../src/models/User');

jest.setTimeout(60000);

let adminToken;
let userToken;
let testTransportId;

const TS = Date.now();
const USER_PREFIX = `jt_${TS}_`;
const CARRIER_PREFIX = `JT_${TS}_`;

// Future dates used throughout the suite
const DEP_TIME = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // +7 days
const ARR_TIME = new Date(DEP_TIME.getTime() + 2 * 60 * 60 * 1000); // +2 hours

beforeAll(async () => {
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(process.env.MONGO_URI);
  }

  // Admin user
  const adminEmail = `${USER_PREFIX}admin@test.com`;
  await User.create({
    fullName: 'Transport Admin',
    email: adminEmail,
    phone: '1234567890',
    password: 'adminpass1',
    role: 'admin',
  });
  const adminRes = await request(app)
    .post('/api/auth/login')
    .send({ email: adminEmail, password: 'adminpass1' });
  adminToken = adminRes.body.token;

  // Regular user
  const userEmail = `${USER_PREFIX}user@test.com`;
  const userRes = await request(app)
    .post('/api/auth/register')
    .send({ fullName: 'Transport User', email: userEmail, phone: '1234567890', password: 'userpass1' });
  userToken = userRes.body.token;

  // Seed a test transportation record
  const record = await Transportation.create({
    type: 'flight',
    carrierName: `${CARRIER_PREFIX}Alpha Airlines`,
    origin: 'New York',
    destination: 'London',
    departureTime: DEP_TIME,
    arrivalTime: ARR_TIME,
    pricePerPerson: 450,
    isActive: true,
  });
  testTransportId = record._id.toString();
});

afterAll(async () => {
  await Transportation.deleteMany({ carrierName: { $regex: `^${CARRIER_PREFIX}` } });
  await User.deleteMany({ email: { $regex: `^${USER_PREFIX}` } });
  if (mongoose.connection.readyState === 1) await mongoose.disconnect();
});

// ── GET all transportation ──────────────────────────────────────────────────
describe('GET /api/transportation', () => {
  test('returns list with success true and pagination', async () => {
    const res = await request(app).get('/api/transportation');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.pagination).toBeDefined();
    expect(res.body.pagination).toMatchObject({
      total: expect.any(Number),
      page: expect.any(Number),
      limit: expect.any(Number),
      pages: expect.any(Number),
    });
  });

  test('pagination works (limit=2)', async () => {
    const res = await request(app).get('/api/transportation?page=1&limit=2');
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeLessThanOrEqual(2);
    expect(res.body.pagination.limit).toBe(2);
    expect(res.body.pagination.page).toBe(1);
  });

  test('filters by type=flight', async () => {
    const res = await request(app).get('/api/transportation?type=flight');
    expect(res.status).toBe(200);
    res.body.data.forEach(r => expect(r.type).toBe('flight'));
  });

  test('filters by type=train', async () => {
    // Seed a train record for this test
    const train = await Transportation.create({
      type: 'train',
      carrierName: `${CARRIER_PREFIX}Train Co`,
      origin: 'Paris',
      destination: 'Berlin',
      departureTime: DEP_TIME,
      arrivalTime: ARR_TIME,
      pricePerPerson: 120,
    });
    const res = await request(app).get('/api/transportation?type=train');
    expect(res.status).toBe(200);
    res.body.data.forEach(r => expect(r.type).toBe('train'));
    await Transportation.findByIdAndDelete(train._id);
  });

  test('filters by type=bus', async () => {
    const bus = await Transportation.create({
      type: 'bus',
      carrierName: `${CARRIER_PREFIX}Bus Lines`,
      origin: 'Madrid',
      destination: 'Lisbon',
      departureTime: DEP_TIME,
      arrivalTime: ARR_TIME,
      pricePerPerson: 40,
    });
    const res = await request(app).get('/api/transportation?type=bus');
    expect(res.status).toBe(200);
    res.body.data.forEach(r => expect(r.type).toBe('bus'));
    await Transportation.findByIdAndDelete(bus._id);
  });

  test('rejects invalid type value', async () => {
    const res = await request(app).get('/api/transportation?type=rocket');
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('filters by minPrice', async () => {
    const res = await request(app).get('/api/transportation?minPrice=200');
    expect(res.status).toBe(200);
    res.body.data.forEach(r => expect(r.pricePerPerson).toBeGreaterThanOrEqual(200));
  });

  test('filters by maxPrice', async () => {
    const res = await request(app).get('/api/transportation?maxPrice=500');
    expect(res.status).toBe(200);
    res.body.data.forEach(r => expect(r.pricePerPerson).toBeLessThanOrEqual(500));
  });

  test('filters by minPrice and maxPrice range', async () => {
    const res = await request(app).get('/api/transportation?minPrice=100&maxPrice=600');
    expect(res.status).toBe(200);
    res.body.data.forEach(r => {
      expect(r.pricePerPerson).toBeGreaterThanOrEqual(100);
      expect(r.pricePerPerson).toBeLessThanOrEqual(600);
    });
  });

  test('returns 400 when minPrice > maxPrice', async () => {
    const res = await request(app).get('/api/transportation?minPrice=500&maxPrice=100');
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('sorts by price ascending', async () => {
    const res = await request(app).get('/api/transportation?sortBy=price&sortOrder=asc');
    expect(res.status).toBe(200);
    const prices = res.body.data.map(r => r.pricePerPerson);
    for (let i = 1; i < prices.length; i++) {
      expect(prices[i]).toBeGreaterThanOrEqual(prices[i - 1]);
    }
  });

  test('sorts by price descending', async () => {
    const res = await request(app).get('/api/transportation?sortBy=price&sortOrder=desc');
    expect(res.status).toBe(200);
    const prices = res.body.data.map(r => r.pricePerPerson);
    for (let i = 1; i < prices.length; i++) {
      expect(prices[i]).toBeLessThanOrEqual(prices[i - 1]);
    }
  });

  test('sorts by departureTime ascending', async () => {
    const res = await request(app).get('/api/transportation?sortBy=departureTime&sortOrder=asc');
    expect(res.status).toBe(200);
    const times = res.body.data.map(r => new Date(r.departureTime).getTime());
    for (let i = 1; i < times.length; i++) {
      expect(times[i]).toBeGreaterThanOrEqual(times[i - 1]);
    }
  });

  test('sorts by departureTime descending', async () => {
    const res = await request(app).get('/api/transportation?sortBy=departureTime&sortOrder=desc');
    expect(res.status).toBe(200);
    const times = res.body.data.map(r => new Date(r.departureTime).getTime());
    for (let i = 1; i < times.length; i++) {
      expect(times[i]).toBeLessThanOrEqual(times[i - 1]);
    }
  });
});

// ── GET /api/transportation/search ─────────────────────────────────────────
describe('GET /api/transportation/search', () => {
  test('returns same shape as GET /api/transportation', async () => {
    const res = await request(app).get('/api/transportation/search');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.pagination).toBeDefined();
  });

  test('searches by origin', async () => {
    const res = await request(app).get('/api/transportation/search?origin=New%20York');
    expect(res.status).toBe(200);
    res.body.data.forEach(r =>
      expect(r.origin.toLowerCase()).toContain('new york')
    );
  });

  test('searches by destination', async () => {
    const res = await request(app).get('/api/transportation/search?destination=London');
    expect(res.status).toBe(200);
    res.body.data.forEach(r =>
      expect(r.destination.toLowerCase()).toContain('london')
    );
  });

  test('searches by origin and destination together', async () => {
    const res = await request(app).get(
      '/api/transportation/search?origin=New%20York&destination=London'
    );
    expect(res.status).toBe(200);
    res.body.data.forEach(r => {
      expect(r.origin.toLowerCase()).toContain('new york');
      expect(r.destination.toLowerCase()).toContain('london');
    });
    expect(res.body.data.length).toBeGreaterThanOrEqual(1);
  });

  test('returns empty array for unmatched search', async () => {
    const res = await request(app).get(
      '/api/transportation/search?origin=NowhereXYZ123&destination=NowhereABC456'
    );
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(0);
    expect(res.body.pagination.total).toBe(0);
  });

  test('filters by departureDate', async () => {
    // Create a record with a specific departure date
    const specificDate = new Date('2027-06-15T10:00:00.000Z');
    const specificArr = new Date('2027-06-15T13:00:00.000Z');
    const specific = await Transportation.create({
      type: 'flight',
      carrierName: `${CARRIER_PREFIX}DateFlight`,
      origin: 'Tokyo',
      destination: 'Seoul',
      departureTime: specificDate,
      arrivalTime: specificArr,
      pricePerPerson: 200,
    });

    const res = await request(app).get('/api/transportation/search?departureDate=2027-06-15');
    expect(res.status).toBe(200);
    expect(res.body.data.some(r => r._id === specific._id.toString())).toBe(true);

    await Transportation.findByIdAndDelete(specific._id);
  });

  test('returns 400 for invalid departureDate', async () => {
    const res = await request(app).get('/api/transportation/search?departureDate=not-a-date');
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});

// ── GET transportation by ID ────────────────────────────────────────────────
describe('GET /api/transportation/:id', () => {
  test('returns record by valid ID', async () => {
    const res = await request(app).get(`/api/transportation/${testTransportId}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data._id).toBe(testTransportId);
    expect(res.body.data.carrierName).toBe(`${CARRIER_PREFIX}Alpha Airlines`);
  });

  test('returns 404 for non-existent ID', async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const res = await request(app).get(`/api/transportation/${fakeId}`);
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  test('returns 400 for invalid ID format', async () => {
    const res = await request(app).get('/api/transportation/not-a-valid-id');
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});

// ── POST create transportation (admin) ─────────────────────────────────────
describe('POST /api/transportation', () => {
  let createdId;

  test('admin can create a transportation record', async () => {
    const res = await request(app)
      .post('/api/transportation')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        type: 'flight',
        carrierName: `${CARRIER_PREFIX}NewAir`,
        origin: 'Chicago',
        destination: 'Miami',
        departureTime: DEP_TIME.toISOString(),
        arrivalTime: ARR_TIME.toISOString(),
        pricePerPerson: 300,
      });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.carrierName).toBe(`${CARRIER_PREFIX}NewAir`);
    expect(res.body.data.type).toBe('flight');
    createdId = res.body.data._id;
  });

  test('regular user cannot create a transportation record', async () => {
    const res = await request(app)
      .post('/api/transportation')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        type: 'bus',
        carrierName: `${CARRIER_PREFIX}UserBus`,
        origin: 'A',
        destination: 'B',
        departureTime: DEP_TIME.toISOString(),
        arrivalTime: ARR_TIME.toISOString(),
        pricePerPerson: 50,
      });
    expect(res.status).toBe(403);
  });

  test('unauthenticated request returns 401', async () => {
    const res = await request(app)
      .post('/api/transportation')
      .send({
        type: 'flight',
        carrierName: `${CARRIER_PREFIX}NoAuth`,
        origin: 'A',
        destination: 'B',
        departureTime: DEP_TIME.toISOString(),
        arrivalTime: ARR_TIME.toISOString(),
        pricePerPerson: 100,
      });
    expect(res.status).toBe(401);
  });

  test('rejects missing required fields', async () => {
    const res = await request(app)
      .post('/api/transportation')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ type: 'flight' }); // missing carrierName, origin, destination, times, price
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('rejects invalid type value', async () => {
    const res = await request(app)
      .post('/api/transportation')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        type: 'helicopter',
        carrierName: `${CARRIER_PREFIX}Bad`,
        origin: 'A',
        destination: 'B',
        departureTime: DEP_TIME.toISOString(),
        arrivalTime: ARR_TIME.toISOString(),
        pricePerPerson: 100,
      });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('rejects arrivalTime before departureTime', async () => {
    const res = await request(app)
      .post('/api/transportation')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        type: 'train',
        carrierName: `${CARRIER_PREFIX}BadTimes`,
        origin: 'A',
        destination: 'B',
        departureTime: ARR_TIME.toISOString(), // departure AFTER arrival
        arrivalTime: DEP_TIME.toISOString(),
        pricePerPerson: 100,
      });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('rejects negative pricePerPerson', async () => {
    const res = await request(app)
      .post('/api/transportation')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        type: 'bus',
        carrierName: `${CARRIER_PREFIX}NegPrice`,
        origin: 'A',
        destination: 'B',
        departureTime: DEP_TIME.toISOString(),
        arrivalTime: ARR_TIME.toISOString(),
        pricePerPerson: -10,
      });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  afterAll(async () => {
    if (createdId) await Transportation.findByIdAndDelete(createdId);
  });
});

// ── PUT update transportation (admin) ──────────────────────────────────────
describe('PUT /api/transportation/:id', () => {
  test('admin can update a transportation record', async () => {
    const res = await request(app)
      .put(`/api/transportation/${testTransportId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ pricePerPerson: 500 });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.pricePerPerson).toBe(500);
  });

  test('regular user cannot update a transportation record', async () => {
    const res = await request(app)
      .put(`/api/transportation/${testTransportId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ pricePerPerson: 999 });
    expect(res.status).toBe(403);
  });

  test('unauthenticated request returns 401', async () => {
    const res = await request(app)
      .put(`/api/transportation/${testTransportId}`)
      .send({ pricePerPerson: 999 });
    expect(res.status).toBe(401);
  });

  test('returns 404 for non-existent record', async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const res = await request(app)
      .put(`/api/transportation/${fakeId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ pricePerPerson: 100 });
    expect(res.status).toBe(404);
  });

  test('returns 400 for invalid ID format', async () => {
    const res = await request(app)
      .put('/api/transportation/not-a-valid-id')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ pricePerPerson: 100 });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('returns 400 for invalid field value on update', async () => {
    const res = await request(app)
      .put(`/api/transportation/${testTransportId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ pricePerPerson: -50 });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});

// ── DELETE transportation (admin) ───────────────────────────────────────────
describe('DELETE /api/transportation/:id', () => {
  test('admin can delete a transportation record', async () => {
    const record = await Transportation.create({
      type: 'bus',
      carrierName: `${CARRIER_PREFIX}ToDelete`,
      origin: 'Oslo',
      destination: 'Stockholm',
      departureTime: DEP_TIME,
      arrivalTime: ARR_TIME,
      pricePerPerson: 60,
    });
    const res = await request(app)
      .delete(`/api/transportation/${record._id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    const gone = await Transportation.findById(record._id);
    expect(gone).toBeNull();
  });

  test('regular user cannot delete a transportation record', async () => {
    const res = await request(app)
      .delete(`/api/transportation/${testTransportId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(403);
  });

  test('unauthenticated request returns 401', async () => {
    const res = await request(app)
      .delete(`/api/transportation/${testTransportId}`);
    expect(res.status).toBe(401);
  });

  test('returns 404 for non-existent record', async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const res = await request(app)
      .delete(`/api/transportation/${fakeId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  test('returns 400 for invalid ID format', async () => {
    const res = await request(app)
      .delete('/api/transportation/not-a-valid-id')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});
