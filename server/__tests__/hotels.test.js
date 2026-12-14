/**
 * Hotel API integration tests
 * Requirements: 6.1–6.6, 14.4
 */
process.env.NODE_ENV = 'test';

const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');
const Destination = require('../src/models/Destination');
const Hotel = require('../src/models/Hotel');
const User = require('../src/models/User');

jest.setTimeout(60000);

let adminToken;
let userToken;
let testDestId;
let testHotelId;

// Use a prefix that does NOT start with "Test" so it isn't cleaned up by
// the destinations test suite's afterAll (which deletes /^Test/ hotel names).
const TS = Date.now();
const USER_PREFIX = `jh_${TS}_`;
const HOTEL_PREFIX = `JH_${TS}_`;
const DEST_PREFIX = `JHDest_${TS}_`;

beforeAll(async () => {
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(process.env.MONGO_URI);
  }

  // Admin user
  const adminEmail = `${USER_PREFIX}admin@test.com`;
  await User.create({ fullName: 'Hotel Admin', email: adminEmail, phone: '1234567890', password: 'adminpass1', role: 'admin' });
  const adminRes = await request(app).post('/api/auth/login').send({ email: adminEmail, password: 'adminpass1' });
  adminToken = adminRes.body.token;

  // Regular user
  const userEmail = `${USER_PREFIX}user@test.com`;
  const userRes = await request(app).post('/api/auth/register').send({ fullName: 'Hotel User', email: userEmail, phone: '1234567890', password: 'userpass1' });
  userToken = userRes.body.token;

  // Test destination
  const dest = await Destination.create({ name: `${DEST_PREFIX}Dest`, description: 'Destination for hotel tests', country: 'Hotelland', estimatedCost: 1500 });
  testDestId = dest._id.toString();

  // Test hotel
  const hotel = await Hotel.create({ name: `${HOTEL_PREFIX}Alpha`, destinationId: testDestId, starRating: 4, pricePerNight: 200, facilities: ['WiFi', 'Pool'] });
  testHotelId = hotel._id.toString();
});

afterAll(async () => {
  await Hotel.deleteMany({ name: { $regex: `^${HOTEL_PREFIX}` } });
  await Destination.deleteMany({ name: { $regex: `^${DEST_PREFIX}` } });
  await User.deleteMany({ email: { $regex: `^${USER_PREFIX}` } });
  if (mongoose.connection.readyState === 1) await mongoose.disconnect();
});

// ── GET all hotels ──────────────────────────────────────────────────────────
describe('GET /api/hotels', () => {
  test('returns hotels list with success true', async () => {
    const res = await request(app).get('/api/hotels');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.pagination).toBeDefined();
  });

  test('filters by destinationId', async () => {
    const res = await request(app).get(`/api/hotels?destinationId=${testDestId}`);
    expect(res.status).toBe(200);
    res.body.data.forEach(h => {
      const hDestId = typeof h.destinationId === 'object' ? h.destinationId._id : h.destinationId;
      expect(hDestId.toString()).toBe(testDestId);
    });
  });

  test('filters by minPrice', async () => {
    const res = await request(app).get('/api/hotels?minPrice=150');
    expect(res.status).toBe(200);
    res.body.data.forEach(h => expect(h.pricePerNight).toBeGreaterThanOrEqual(150));
  });

  test('filters by maxPrice', async () => {
    const res = await request(app).get('/api/hotels?maxPrice=300');
    expect(res.status).toBe(200);
    res.body.data.forEach(h => expect(h.pricePerNight).toBeLessThanOrEqual(300));
  });

  test('filters by minStars', async () => {
    const res = await request(app).get('/api/hotels?minStars=4');
    expect(res.status).toBe(200);
    res.body.data.forEach(h => expect(h.starRating).toBeGreaterThanOrEqual(4));
  });

  test('searches by hotel name', async () => {
    const searchName = `${HOTEL_PREFIX}Alpha`;
    const res = await request(app).get(`/api/hotels?q=${encodeURIComponent(searchName)}`);
    expect(res.status).toBe(200);
    expect(res.body.data.some(h => h.name.includes(`${HOTEL_PREFIX}Alpha`))).toBe(true);
  });

  test('pagination works', async () => {
    const res = await request(app).get('/api/hotels?page=1&limit=2');
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeLessThanOrEqual(2);
  });
});

// ── GET hotel by ID ────────────────────────────────────────────────────────
describe('GET /api/hotels/:id', () => {
  test('returns hotel by valid ID with destination populated', async () => {
    const res = await request(app).get(`/api/hotels/${testHotelId}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data._id).toBe(testHotelId);
    expect(res.body.data.name).toBe(`${HOTEL_PREFIX}Alpha`);
    expect(res.body.data.destinationId).toBeDefined();
  });

  test('returns 404 for non-existent hotel', async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const res = await request(app).get(`/api/hotels/${fakeId}`);
    expect(res.status).toBe(404);
  });
});

// ── GET hotels by destination ──────────────────────────────────────────────
describe('GET /api/hotels/destination/:destinationId', () => {
  test('returns hotels for the given destination', async () => {
    const res = await request(app).get(`/api/hotels/destination/${testDestId}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    res.body.data.forEach(h => {
      const hDestId = typeof h.destinationId === 'object' ? h.destinationId._id : h.destinationId;
      expect(hDestId.toString()).toBe(testDestId);
    });
  });

  test('returns empty array for destination with no hotels', async () => {
    const emptyDest = await Destination.create({ name: `${DEST_PREFIX}Empty`, description: 'No hotels', country: 'Empty', estimatedCost: 500 });
    const res = await request(app).get(`/api/hotels/destination/${emptyDest._id}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(0);
    await Destination.findByIdAndDelete(emptyDest._id);
  });
});

// ── POST create hotel (admin) ──────────────────────────────────────────────
describe('POST /api/hotels', () => {
  let createdHotelId;

  test('admin can create a hotel', async () => {
    const res = await request(app)
      .post('/api/hotels')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: `${HOTEL_PREFIX}New`, destinationId: testDestId, starRating: 3, pricePerNight: 150, facilities: ['WiFi'] });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBe(`${HOTEL_PREFIX}New`);
    createdHotelId = res.body.data._id;
  });

  test('regular user cannot create a hotel', async () => {
    const res = await request(app)
      .post('/api/hotels')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: `${HOTEL_PREFIX}Unauthorized`, destinationId: testDestId, pricePerNight: 100 });
    expect(res.status).toBe(403);
  });

  test('unauthenticated request cannot create a hotel', async () => {
    const res = await request(app)
      .post('/api/hotels')
      .send({ name: `${HOTEL_PREFIX}NoAuth`, destinationId: testDestId, pricePerNight: 100 });
    expect(res.status).toBe(401);
  });

  test('rejects missing required fields', async () => {
    const res = await request(app)
      .post('/api/hotels')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: `${HOTEL_PREFIX}MissingFields` }); // missing destinationId and pricePerNight
    expect(res.status).toBe(400);
  });

  afterAll(async () => {
    if (createdHotelId) await Hotel.findByIdAndDelete(createdHotelId);
  });
});

// ── PUT update hotel (admin) ───────────────────────────────────────────────
describe('PUT /api/hotels/:id', () => {
  test('admin can update a hotel', async () => {
    const res = await request(app)
      .put(`/api/hotels/${testHotelId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: `${HOTEL_PREFIX}AlphaUpdated`, destinationId: testDestId, starRating: 5, pricePerNight: 250 });
    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe(`${HOTEL_PREFIX}AlphaUpdated`);
    expect(res.body.data.pricePerNight).toBe(250);
  });

  test('regular user cannot update a hotel', async () => {
    const res = await request(app)
      .put(`/api/hotels/${testHotelId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'Hacked Hotel' });
    expect(res.status).toBe(403);
  });

  test('returns 404 for non-existent hotel', async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const res = await request(app)
      .put(`/api/hotels/${fakeId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: `${HOTEL_PREFIX}Ghost`, destinationId: testDestId, pricePerNight: 100 });
    expect(res.status).toBe(404);
  });
});

// ── DELETE hotel (admin) ───────────────────────────────────────────────────
describe('DELETE /api/hotels/:id', () => {
  test('admin can delete a hotel', async () => {
    const hotel = await Hotel.create({ name: `${HOTEL_PREFIX}ToDelete`, destinationId: testDestId, pricePerNight: 100 });
    const res = await request(app)
      .delete(`/api/hotels/${hotel._id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    const gone = await Hotel.findById(hotel._id);
    expect(gone).toBeNull();
  });

  test('regular user cannot delete a hotel', async () => {
    const res = await request(app)
      .delete(`/api/hotels/${testHotelId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(403);
  });

  test('returns 404 for non-existent hotel', async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const res = await request(app)
      .delete(`/api/hotels/${fakeId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(404);
  });
});
