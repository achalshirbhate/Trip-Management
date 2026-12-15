/**
 * Admin API integration, security & property tests
 * Requirements: 14.1–14.8
 *
 * Property 34: Admin access control
 * Property 37: Admin analytics counts reflect database state
 */
process.env.NODE_ENV = 'test';

const request = require('supertest');
const mongoose = require('mongoose');
const fc = require('fast-check');
const app = require('../server');
const User = require('../src/models/User');
const Destination = require('../src/models/Destination');
const Hotel = require('../src/models/Hotel');
const Transportation = require('../src/models/Transportation');
const Trip = require('../src/models/Trip');
const Booking = require('../src/models/Booking');
const Payment = require('../src/models/Payment');
const Notification = require('../src/models/Notification');

jest.setTimeout(60000);

const TS = Date.now();
const PREFIX = `jadm_${TS}_`;

let adminToken;
let adminId;
let user1Token;
let user1Id;
let user2Token;
let user2Id;
let destId;
let hotelId;
let transportId;
let tripId;
let paidBookingId;
let pendingBookingId;
let cancelledPaidBookingId;

const futureDate = (days) => {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
};

beforeAll(async () => {
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(process.env.MONGO_URI);
  }

  // Register admin user (promote role in DB)
  const admRes = await request(app).post('/api/auth/register').send({
    fullName: `${PREFIX}Admin`,
    email: `${PREFIX}admin@test.com`,
    phone: '1112223333',
    password: 'password123',
  });
  adminId = admRes.body.user._id;
  await User.findByIdAndUpdate(adminId, { role: 'admin' });
  const admLogin = await request(app).post('/api/auth/login').send({
    email: `${PREFIX}admin@test.com`,
    password: 'password123',
  });
  adminToken = admLogin.body.token;

  // Register regular user 1 & user 2
  const u1Res = await request(app).post('/api/auth/register').send({
    fullName: `${PREFIX}Alice Alpha`,
    email: `${PREFIX}alice@test.com`,
    phone: '2223334444',
    password: 'password123',
  });
  user1Token = u1Res.body.token;
  user1Id = u1Res.body.user._id;

  const u2Res = await request(app).post('/api/auth/register').send({
    fullName: `${PREFIX}Bob Beta`,
    email: `${PREFIX}bob@test.com`,
    phone: '3334445555',
    password: 'password123',
  });
  user2Token = u2Res.body.token;
  user2Id = u2Res.body.user._id;

  // Create content, trip, bookings, and payments
  const dest = await Destination.create({
    name: `${PREFIX}Zurich`,
    description: 'Admin test destination',
    country: 'Switzerland',
    estimatedCost: 3000,
  });
  destId = dest._id.toString();

  const hotel = await Hotel.create({
    name: `${PREFIX}AlpineHotel`,
    destinationId: destId,
    pricePerNight: 250,
  });
  hotelId = hotel._id.toString();

  const transport = await Transportation.create({
    type: 'flight',
    carrierName: `${PREFIX}SwissAir`,
    origin: 'London',
    destination: 'Zurich',
    departureTime: futureDate(25),
    arrivalTime: new Date(futureDate(25).getTime() + 2 * 3600 * 1000),
    pricePerPerson: 150,
    destinationId: destId,
  });
  transportId = transport._id.toString();

  const trip = await Trip.create({
    userId: user1Id,
    destinationId: destId,
    title: `${PREFIX}SwissTrip`,
    departureDate: futureDate(20),
    returnDate: futureDate(26),
    travelers: 2,
    budget: 2500,
  });
  tripId = trip._id.toString();

  // Booking 1: Paid hotel booking ($500)
  const bk1 = await request(app)
    .post('/api/bookings')
    .set('Authorization', `Bearer ${user1Token}`)
    .send({
      bookingType: 'hotel',
      hotelId,
      checkIn: futureDate(20).toISOString(),
      checkOut: futureDate(22).toISOString(), // 2 * $250 = $500
      guests: 2,
      tripId,
    });
  paidBookingId = bk1.body.data._id;

  const p1Create = await request(app)
    .post('/api/payments/create')
    .set('Authorization', `Bearer ${user1Token}`)
    .send({ bookingId: paidBookingId, cardHolderName: 'Alice', cardLastFour: '4242' });
  await request(app)
    .post('/api/payments/verify')
    .set('Authorization', `Bearer ${user1Token}`)
    .send({ paymentId: p1Create.body.data._id, bookingId: paidBookingId });

  // Booking 2: Pending transportation booking ($300)
  const bk2 = await request(app)
    .post('/api/bookings')
    .set('Authorization', `Bearer ${user2Token}`)
    .send({
      bookingType: 'transportation',
      transportationId: transportId,
      travelers: 2, // 2 * $150 = $300
    });
  pendingBookingId = bk2.body.data._id;

  // Booking 3: Paid then cancelled hotel booking ($250) — must be excluded from revenue
  const bk3 = await request(app)
    .post('/api/bookings')
    .set('Authorization', `Bearer ${user2Token}`)
    .send({
      bookingType: 'hotel',
      hotelId,
      checkIn: futureDate(35).toISOString(),
      checkOut: futureDate(36).toISOString(), // 1 * $250 = $250
      guests: 1,
    });
  cancelledPaidBookingId = bk3.body.data._id;

  const p3Create = await request(app)
    .post('/api/payments/create')
    .set('Authorization', `Bearer ${user2Token}`)
    .send({ bookingId: cancelledPaidBookingId, cardHolderName: 'Bob', cardLastFour: '4242' });
  await request(app)
    .post('/api/payments/verify')
    .set('Authorization', `Bearer ${user2Token}`)
    .send({ paymentId: p3Create.body.data._id, bookingId: cancelledPaidBookingId });
  await request(app)
    .patch(`/api/bookings/${cancelledPaidBookingId}/cancel`)
    .set('Authorization', `Bearer ${user2Token}`);
});

afterAll(async () => {
  await Notification.deleteMany({ userId: { $in: [adminId, user1Id, user2Id] } });
  await Payment.deleteMany({ userId: { $in: [adminId, user1Id, user2Id] } });
  await Booking.deleteMany({ userId: { $in: [adminId, user1Id, user2Id] } });
  await Trip.deleteMany({ title: { $regex: `^${PREFIX}` } });
  await Transportation.deleteMany({ carrierName: { $regex: `^${PREFIX}` } });
  await Hotel.deleteMany({ name: { $regex: `^${PREFIX}` } });
  await Destination.deleteMany({ name: { $regex: `^${PREFIX}` } });
  await User.deleteMany({ email: { $regex: `^${PREFIX}` } });
  if (mongoose.connection.readyState === 1) await mongoose.disconnect();
});

// ── Authentication & Admin Authorization ──────────────────────────────────────
describe('Admin security & access control (401 / 403)', () => {
  test('returns 401 when unauthenticated on all admin routes', async () => {
    const fakeId = new mongoose.Types.ObjectId().toString();
    const calls = [
      request(app).get('/api/admin/analytics'),
      request(app).get('/api/admin/users'),
      request(app).get(`/api/admin/users/${fakeId}`),
      request(app).put(`/api/admin/users/${fakeId}`).send({ fullName: 'X' }),
      request(app).patch(`/api/admin/users/${fakeId}/status`).send({ isActive: false }),
      request(app).get('/api/admin/bookings'),
      request(app).get(`/api/admin/bookings/${fakeId}`),
      request(app).put(`/api/admin/bookings/${fakeId}/status`).send({ status: 'confirmed' }),
    ];
    const results = await Promise.all(calls);
    results.forEach((r) => expect(r.status).toBe(401));
  });

  // Feature: travel-planning-booking, Property 34: Admin access control
  test('Property 34: returns 403 Forbidden for any non-admin user on all admin routes', async () => {
    const endpoints = [
      { method: 'get', path: '/api/admin/analytics' },
      { method: 'get', path: '/api/admin/users' },
      { method: 'get', path: `/api/admin/users/${user1Id}` },
      { method: 'put', path: `/api/admin/users/${user1Id}`, body: { fullName: 'Hack' } },
      { method: 'patch', path: `/api/admin/users/${user1Id}/status`, body: { isActive: false } },
      { method: 'get', path: '/api/admin/bookings' },
      { method: 'get', path: `/api/admin/bookings/${paidBookingId}` },
      { method: 'put', path: `/api/admin/bookings/${paidBookingId}/status`, body: { status: 'cancelled' } },
    ];

    await fc.assert(
      fc.asyncProperty(
        fc.constantFrom(...endpoints),
        async (ep) => {
          const req = request(app)[ep.method](ep.path).set('Authorization', `Bearer ${user1Token}`);
          if (ep.body) req.send(ep.body);
          const res = await req;
          expect(res.status).toBe(403);
          expect(res.body.success).toBe(false);
        }
      ),
      { numRuns: 24 }
    );
  });
});

// ── Admin User Management ─────────────────────────────────────────────────────
describe('Admin User Management APIs', () => {
  test('GET /api/admin/users supports search, filtering, pagination, and omits password', async () => {
    const searchRes = await request(app)
      .get(`/api/admin/users?q=${encodeURIComponent(`${PREFIX}Alice`)}&role=user&isActive=true&page=1&limit=5`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(searchRes.status).toBe(200);
    expect(searchRes.body.success).toBe(true);
    expect(searchRes.body.data).toHaveLength(1);
    expect(searchRes.body.data[0].email).toBe(`${PREFIX}alice@test.com`);
    expect(searchRes.body.data[0].password).toBeUndefined();
    expect(searchRes.body.data[0].passwordHash).toBeUndefined();
    expect(searchRes.body.counts.total).toBeGreaterThanOrEqual(3);
    expect(searchRes.body.pagination.total).toBe(1);
  });

  test('GET /api/admin/users/:id returns user details + counts, and handles invalid/missing IDs', async () => {
    const ok = await request(app)
      .get(`/api/admin/users/${user1Id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(ok.status).toBe(200);
    expect(ok.body.data.tripsCount).toBe(1);
    expect(ok.body.data.bookingsCount).toBe(1);
    expect(ok.body.data.password).toBeUndefined();

    const badId = await request(app)
      .get('/api/admin/users/not-an-id')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(badId.status).toBe(400);

    const missing = await request(app)
      .get(`/api/admin/users/${new mongoose.Types.ObjectId().toString()}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(missing.status).toBe(404);
  });

  test('PUT /api/admin/users/:id updates permitted fields and blocks role escalation', async () => {
    const roleAttempt = await request(app)
      .put(`/api/admin/users/${user1Id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'admin' });
    expect(roleAttempt.status).toBe(403);

    const ok = await request(app)
      .put(`/api/admin/users/${user1Id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ fullName: `${PREFIX}Alice Updated`, phone: '9998887777' });
    expect(ok.status).toBe(200);
    expect(ok.body.data.fullName).toBe(`${PREFIX}Alice Updated`);
    expect(ok.body.data.phone).toBe('9998887777');
    expect(ok.body.data.role).toBe('user');
  });

  test('PATCH /api/admin/users/:id/status activates/deactivates user and blocks self-deactivation', async () => {
    // Self-deactivation blocked
    const selfDeactivate = await request(app)
      .patch(`/api/admin/users/${adminId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false });
    expect(selfDeactivate.status).toBe(400);

    // Deactivate user2
    const deactivate = await request(app)
      .patch(`/api/admin/users/${user2Id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false });
    expect(deactivate.status).toBe(200);
    expect(deactivate.body.data.isActive).toBe(false);

    // Deactivated user cannot access protected routes
    const blocked = await request(app)
      .get('/api/users/profile')
      .set('Authorization', `Bearer ${user2Token}`);
    expect(blocked.status).toBe(401);

    // Reactivate user2
    const reactivate = await request(app)
      .patch(`/api/admin/users/${user2Id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: true });
    expect(reactivate.status).toBe(200);
    expect(reactivate.body.data.isActive).toBe(true);
  });
});

// ── Admin Booking Management ──────────────────────────────────────────────────
describe('Admin Booking Management APIs', () => {
  test('GET /api/admin/bookings lists bookings with search, filters, and pagination', async () => {
    const res = await request(app)
      .get(`/api/admin/bookings?status=paid&bookingType=hotel&q=${encodeURIComponent(`${PREFIX}AlpineHotel`)}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.some((b) => b._id === paidBookingId)).toBe(true);
    const match = res.body.data.find((b) => b._id === paidBookingId);
    expect(match.userId.email).toBe(`${PREFIX}alice@test.com`);
    expect(match.hotelId.name).toBe(`${PREFIX}AlpineHotel`);
    expect(match.confirmationNumber).toMatch(/^WW-BK-/);
    expect(match.paymentStatus).toBe('paid');
  });

  test('GET /api/admin/bookings/:id returns booking details + payment history, handles invalid/missing IDs', async () => {
    const res = await request(app)
      .get(`/api/admin/bookings/${paidBookingId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data._id).toBe(paidBookingId);
    expect(res.body.data.payments).toHaveLength(1);
    expect(res.body.data.payments[0].amount).toBe(500);
    expect(res.body.data.payments[0].cardNumber).toBeUndefined();

    const bad = await request(app)
      .get('/api/admin/bookings/bad-id')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(bad.status).toBe(400);

    const missing = await request(app)
      .get(`/api/admin/bookings/${new mongoose.Types.ObjectId().toString()}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(missing.status).toBe(404);
  });

  test('PUT /api/admin/bookings/:id/status updates status cleanly without altering payment amounts', async () => {
    const res = await request(app)
      .put(`/api/admin/bookings/${pendingBookingId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'confirmed' });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('confirmed');
    expect(res.body.data.paymentStatus).toBe('unpaid');

    const badStatus = await request(app)
      .put(`/api/admin/bookings/${pendingBookingId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'invalid-status' });
    expect(badStatus.status).toBe(400);
  });
});

// ── Admin Analytics & Revenue Integrity ───────────────────────────────────────
describe('GET /api/admin/analytics', () => {
  test('computes live MongoDB analytics, excludes cancelled bookings, and deduplicates duplicate payment records', async () => {
    // Insert a duplicate confirmed payment for paidBookingId directly in DB to verify deduplication
    const dupPayment = await Payment.create({
      bookingId: paidBookingId,
      userId: user1Id,
      confirmationNumber: `WW-PAY-DUP${TS}`,
      transactionRef: `TXN-DUP${TS}`,
      amount: 500,
      status: 'confirmed',
    });

    try {
      const [
        res,
        expectedUsers,
        expectedActiveUsers,
        expectedInactiveUsers,
        expectedDestinations,
        expectedHotels,
        expectedTransport,
        expectedTrips,
        expectedBookings,
      ] = await Promise.all([
        request(app).get('/api/admin/analytics').set('Authorization', `Bearer ${adminToken}`),
        User.countDocuments(),
        User.countDocuments({ isActive: true }),
        User.countDocuments({ isActive: false }),
        Destination.countDocuments(),
        Hotel.countDocuments(),
        Transportation.countDocuments(),
        Trip.countDocuments(),
        Booking.countDocuments(),
      ]);

      expect(res.status).toBe(200);
      const data = res.body.data;
      expect(data.totalUsers).toBe(expectedUsers);
      expect(data.activeUsers).toBe(expectedActiveUsers);
      expect(data.inactiveUsers).toBe(expectedInactiveUsers);
      expect(data.totalDestinations).toBe(expectedDestinations);
      expect(data.totalHotels).toBe(expectedHotels);
      expect(data.totalTransportation).toBe(expectedTransport);
      expect(data.totalTrips).toBe(expectedTrips);
      expect(data.totalBookings).toBe(expectedBookings);
      expect(Array.isArray(data.recentBookings)).toBe(true);
      expect(Array.isArray(data.recentRegistrations)).toBe(true);
      // Ensure recentRegistrations never expose password
      data.recentRegistrations.forEach((u) => {
        expect(u.password).toBeUndefined();
      });

      // Verify exact deduplicated non-cancelled revenue against direct collection query
      const nonCancelledPaidPayments = await Payment.aggregate([
        { $match: { status: 'confirmed' } },
        {
          $lookup: {
            from: 'bookings',
            localField: 'bookingId',
            foreignField: '_id',
            as: 'booking',
          },
        },
        { $unwind: '$booking' },
        { $match: { 'booking.status': { $ne: 'cancelled' } } },
        { $group: { _id: '$bookingId', amount: { $first: '$amount' } } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]);
      const expectedRevenue = Number((nonCancelledPaidPayments[0]?.total || 0).toFixed(2));
      expect(data.totalRevenue).toBe(expectedRevenue);
    } finally {
      await Payment.findByIdAndDelete(dupPayment._id);
    }
  });

  test('handles empty database collections gracefully without errors', async () => {
    const userSpy = jest.spyOn(User, 'aggregate').mockResolvedValue([]);
    const userFindSpy = jest.spyOn(User, 'find').mockReturnValue({
      select: () => ({ sort: () => ({ limit: () => Promise.resolve([]) }) }),
    });
    const destSpy = jest.spyOn(Destination, 'countDocuments').mockResolvedValue(0);
    const hotelSpy = jest.spyOn(Hotel, 'countDocuments').mockResolvedValue(0);
    const transSpy = jest.spyOn(Transportation, 'countDocuments').mockResolvedValue(0);
    const tripSpy = jest.spyOn(Trip, 'countDocuments').mockResolvedValue(0);
    const bkAggSpy = jest.spyOn(Booking, 'aggregate').mockResolvedValue([]);
    const bkFindSpy = jest.spyOn(Booking, 'find').mockReturnValue({
      sort: () => ({
        limit: () => ({
          populate: () => ({
            populate: () => Promise.resolve([]),
          }),
        }),
      }),
    });
    const paySpy = jest.spyOn(Payment, 'aggregate').mockResolvedValue([]);

    try {
      const res = await request(app)
        .get('/api/admin/analytics')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data).toMatchObject({
        totalUsers: 0,
        activeUsers: 0,
        inactiveUsers: 0,
        totalDestinations: 0,
        totalHotels: 0,
        totalTransportation: 0,
        totalTrips: 0,
        totalBookings: 0,
        totalRevenue: 0,
        recentBookings: [],
        recentRegistrations: [],
      });
    } finally {
      userSpy.mockRestore();
      userFindSpy.mockRestore();
      destSpy.mockRestore();
      hotelSpy.mockRestore();
      transSpy.mockRestore();
      tripSpy.mockRestore();
      bkAggSpy.mockRestore();
      bkFindSpy.mockRestore();
      paySpy.mockRestore();
    }
  });

  // Feature: travel-planning-booking, Property 37: Admin analytics counts reflect database state
  test('Property 37: Analytics counts and revenue match exact MongoDB collection state across dynamic mutations', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 50, max: 500 }),
        async (nightlyRate) => {
          const h = await Hotel.create({
            name: `${PREFIX}P37_H_${Date.now()}`,
            destinationId: destId,
            pricePerNight: nightlyRate,
          });
          let bkId;
          let payId;

          try {
            const beforeRes = await request(app)
              .get('/api/admin/analytics')
              .set('Authorization', `Bearer ${adminToken}`);
            expect(beforeRes.status).toBe(200);
            const revBefore = beforeRes.body.data.totalRevenue;
            const bkBefore = beforeRes.body.data.totalBookings;
            const hotelsBefore = beforeRes.body.data.totalHotels;

            const bkRes = await request(app)
              .post('/api/bookings')
              .set('Authorization', `Bearer ${user1Token}`)
              .send({
                bookingType: 'hotel',
                hotelId: h._id.toString(),
                checkIn: futureDate(110).toISOString(),
                checkOut: futureDate(112).toISOString(), // 2 nights
                guests: 1,
              });
            expect(bkRes.status).toBe(201);
            bkId = bkRes.body.data._id;

            const pCreate = await request(app)
              .post('/api/payments/create')
              .set('Authorization', `Bearer ${user1Token}`)
              .send({ bookingId: bkId, cardHolderName: 'P37', cardLastFour: '4242' });
            payId = pCreate.body.data._id;

            await request(app)
              .post('/api/payments/verify')
              .set('Authorization', `Bearer ${user1Token}`)
              .send({ paymentId: payId, bookingId: bkId });

            const afterRes = await request(app)
              .get('/api/admin/analytics')
              .set('Authorization', `Bearer ${adminToken}`);
            expect(afterRes.status).toBe(200);
            expect(afterRes.body.data.totalHotels).toBe(hotelsBefore);
            expect(afterRes.body.data.totalBookings).toBe(bkBefore + 1);
            expect(afterRes.body.data.totalRevenue).toBe(revBefore + nightlyRate * 2);
          } finally {
            if (payId) await Payment.findByIdAndDelete(payId);
            if (bkId) await Booking.findByIdAndDelete(bkId);
            await Hotel.findByIdAndDelete(h._id);
          }
        }
      ),
      { numRuns: 6 }
    );
  });
});
