/**
 * Notification API integration & property tests
 * Requirements: 13.1–13.5
 *
 * Property 33: Notifications created on booking events
 */
process.env.NODE_ENV = 'test';

const request = require('supertest');
const mongoose = require('mongoose');
const fc = require('fast-check');
const app = require('../server');
const User = require('../src/models/User');
const Destination = require('../src/models/Destination');
const Hotel = require('../src/models/Hotel');
const Booking = require('../src/models/Booking');
const Payment = require('../src/models/Payment');
const Notification = require('../src/models/Notification');

jest.setTimeout(60000);

const TS = Date.now();
const PREFIX = `jnotif_${TS}_`;

let user1Token;
let user1Id;
let user2Token;
let user2Id;
let testDestId;
let testHotelId;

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

  const u1 = await request(app).post('/api/auth/register').send({
    fullName: 'Notif User 1',
    email: `${PREFIX}u1@test.com`,
    phone: '1234567890',
    password: 'password123',
  });
  user1Token = u1.body.token;
  user1Id = u1.body.user._id;

  const u2 = await request(app).post('/api/auth/register').send({
    fullName: 'Notif User 2',
    email: `${PREFIX}u2@test.com`,
    phone: '0987654321',
    password: 'password123',
  });
  user2Token = u2.body.token;
  user2Id = u2.body.user._id;

  const dest = await Destination.create({
    name: `${PREFIX}Vienna`,
    description: 'Notification test destination',
    country: 'Austria',
    estimatedCost: 2200,
  });
  testDestId = dest._id.toString();

  const hotel = await Hotel.create({
    name: `${PREFIX}GrandHotel`,
    destinationId: testDestId,
    pricePerNight: 180,
  });
  testHotelId = hotel._id.toString();
});

afterAll(async () => {
  await Notification.deleteMany({ userId: { $in: [user1Id, user2Id] } });
  await Payment.deleteMany({ userId: { $in: [user1Id, user2Id] } });
  await Booking.deleteMany({ userId: { $in: [user1Id, user2Id] } });
  await Hotel.deleteMany({ name: { $regex: `^${PREFIX}` } });
  await Destination.deleteMany({ name: { $regex: `^${PREFIX}` } });
  await User.deleteMany({ email: { $regex: `^${PREFIX}` } });
  if (mongoose.connection.readyState === 1) await mongoose.disconnect();
});

// ── Authentication enforcement ────────────────────────────────────────────────
describe('Authentication enforcement (401)', () => {
  test('all notification routes require JWT', async () => {
    const fakeId = new mongoose.Types.ObjectId().toString();
    const calls = [
      request(app).get('/api/notifications'),
      request(app).get(`/api/notifications/${fakeId}`),
      request(app).patch(`/api/notifications/${fakeId}/read`),
      request(app).patch('/api/notifications/read-all'),
      request(app).delete(`/api/notifications/${fakeId}`),
    ];
    const results = await Promise.all(calls);
    results.forEach((r) => expect(r.status).toBe(401));
  });
});

// ── Event-driven notifications (Phase 5 integration) ──────────────────────────
describe('Notification generation from booking & payment events', () => {
  let bookingId;

  afterAll(async () => {
    await Notification.deleteMany({ userId: user1Id });
    await Payment.deleteMany({ userId: user1Id });
    await Booking.deleteMany({ userId: user1Id });
  });

  test('generates payment_failed, booking_confirmed, and booking_cancelled notifications without duplicates', async () => {
    const bkRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        bookingType: 'hotel',
        hotelId: testHotelId,
        checkIn: futureDate(15).toISOString(),
        checkOut: futureDate(18).toISOString(),
        guests: 2,
      });
    expect(bkRes.status).toBe(201);
    bookingId = bkRes.body.data._id;

    // Failed payment triggers payment_failed notification
    const pFailCreate = await request(app)
      .post('/api/payments/create')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ bookingId, cardHolderName: 'Notif User 1', cardLastFour: '0000' });
    expect(pFailCreate.status).toBe(201);

    const pFailVerify = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ paymentId: pFailCreate.body.data._id, bookingId });
    expect(pFailVerify.status).toBe(400);

    // Valid payment verification triggers booking_confirmed notification
    const pOkCreate = await request(app)
      .post('/api/payments/create')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ bookingId, cardHolderName: 'Notif User 1', cardLastFour: '4242' });
    expect(pOkCreate.status).toBe(201);

    const pOkVerify = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ paymentId: pOkCreate.body.data._id, bookingId });
    expect(pOkVerify.status).toBe(200);

    // Cancelling triggers booking_cancelled notification
    const cancelRes = await request(app)
      .patch(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${user1Token}`);
    expect(cancelRes.status).toBe(200);

    const listRes = await request(app)
      .get('/api/notifications?limit=20')
      .set('Authorization', `Bearer ${user1Token}`);
    expect(listRes.status).toBe(200);

    const types = listRes.body.data.map((n) => n.type);
    expect(types).toContain('payment_failed');
    expect(types).toContain('booking_confirmed');
    expect(types).toContain('booking_cancelled');
    expect(listRes.body.unreadCount).toBe(3);

    // Verify newest-first ordering
    const createdTimes = listRes.body.data.map((n) => new Date(n.createdAt).getTime());
    for (let i = 1; i < createdTimes.length; i++) {
      expect(createdTimes[i - 1]).toBeGreaterThanOrEqual(createdTimes[i]);
    }
  });
});

// ── CRUD, Read/Unread, Ownership ──────────────────────────────────────────────
describe('Notification read, read-all, delete, and ownership isolation', () => {
  let u1Notif1;
  let u1Notif2;
  let u2Notif;

  beforeAll(async () => {
    await Notification.deleteMany({ userId: { $in: [user1Id, user2Id] } });
    const n1 = await Notification.create({
      userId: user1Id,
      message: `${PREFIX}First notification`,
      type: 'booking_confirmed',
      isRead: false,
    });
    const n2 = await Notification.create({
      userId: user1Id,
      message: `${PREFIX}Second notification`,
      type: 'general',
      isRead: false,
    });
    const n3 = await Notification.create({
      userId: user2Id,
      message: `${PREFIX}User 2 private notification`,
      type: 'reminder',
      isRead: false,
    });
    u1Notif1 = n1._id.toString();
    u1Notif2 = n2._id.toString();
    u2Notif = n3._id.toString();
  });

  test('GET /api/notifications returns only owned notifications, pagination, and unreadCount', async () => {
    const res = await request(app)
      .get('/api/notifications?page=1&limit=10')
      .set('Authorization', `Bearer ${user1Token}`);

    expect(res.status).toBe(200);
    expect(res.body.unreadCount).toBe(2);
    expect(res.body.pagination.total).toBe(2);
    const ids = res.body.data.map((n) => n._id);
    expect(ids).toContain(u1Notif1);
    expect(ids).toContain(u1Notif2);
    expect(ids).not.toContain(u2Notif);
  });

  test('GET /api/notifications/:id enforces ownership (404 for another user)', async () => {
    const own = await request(app)
      .get(`/api/notifications/${u1Notif1}`)
      .set('Authorization', `Bearer ${user1Token}`);
    expect(own.status).toBe(200);

    const other = await request(app)
      .get(`/api/notifications/${u1Notif1}`)
      .set('Authorization', `Bearer ${user2Token}`);
    expect(other.status).toBe(404);
  });

  test('PATCH /api/notifications/:id/read marks single notification read and updates unreadCount', async () => {
    const other = await request(app)
      .patch(`/api/notifications/${u1Notif1}/read`)
      .set('Authorization', `Bearer ${user2Token}`);
    expect(other.status).toBe(404);

    const res = await request(app)
      .patch(`/api/notifications/${u1Notif1}/read`)
      .set('Authorization', `Bearer ${user1Token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.isRead).toBe(true);
    expect(res.body.unreadCount).toBe(1);
  });

  test('PATCH /api/notifications/read-all marks all user notifications read without touching other users', async () => {
    const res = await request(app)
      .patch('/api/notifications/read-all')
      .set('Authorization', `Bearer ${user1Token}`);
    expect(res.status).toBe(200);
    expect(res.body.unreadCount).toBe(0);
    expect(res.body.modifiedCount).toBe(1);

    // User 2's notification must remain unread
    const u2Check = await request(app)
      .get(`/api/notifications/${u2Notif}`)
      .set('Authorization', `Bearer ${user2Token}`);
    expect(u2Check.status).toBe(200);
    expect(u2Check.body.data.isRead).toBe(false);
  });

  test('DELETE /api/notifications/:id deletes owned notification and blocks non-owner', async () => {
    const other = await request(app)
      .delete(`/api/notifications/${u1Notif2}`)
      .set('Authorization', `Bearer ${user2Token}`);
    expect(other.status).toBe(404);

    const del = await request(app)
      .delete(`/api/notifications/${u1Notif2}`)
      .set('Authorization', `Bearer ${user1Token}`);
    expect(del.status).toBe(200);

    const after = await request(app)
      .get(`/api/notifications/${u1Notif2}`)
      .set('Authorization', `Bearer ${user1Token}`);
    expect(after.status).toBe(404);
  });
});

// ── Property-Based Test (fast-check) ──────────────────────────────────────────
describe('Property-based notification tests', () => {
  // Feature: travel-planning-booking, Property 33: Notifications created on booking events
  test('Property 33: Booking confirmation creates an unread notification that transitions to isRead=true on markRead', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 1, max: 4 }),
        async (nights) => {
          const offset = 120 + Math.floor(Math.random() * 500);
          const bkRes = await request(app)
            .post('/api/bookings')
            .set('Authorization', `Bearer ${user2Token}`)
            .send({
              bookingType: 'hotel',
              hotelId: testHotelId,
              checkIn: futureDate(offset).toISOString(),
              checkOut: futureDate(offset + nights).toISOString(),
              guests: 1,
            });
          expect(bkRes.status).toBe(201);
          const bkId = bkRes.body.data._id;

          try {
            const pCreate = await request(app)
              .post('/api/payments/create')
              .set('Authorization', `Bearer ${user2Token}`)
              .send({ bookingId: bkId, cardHolderName: 'PBT', cardLastFour: '4242' });
            expect(pCreate.status).toBe(201);

            const pVerify = await request(app)
              .post('/api/payments/verify')
              .set('Authorization', `Bearer ${user2Token}`)
              .send({ paymentId: pCreate.body.data._id, bookingId: bkId });
            expect(pVerify.status).toBe(200);

            const notif = await Notification.findOne({
              userId: user2Id,
              bookingId: bkId,
              type: 'booking_confirmed',
            });
            expect(notif).toBeTruthy();
            expect(notif.isRead).toBe(false);

            const readRes = await request(app)
              .patch(`/api/notifications/${notif._id}/read`)
              .set('Authorization', `Bearer ${user2Token}`);
            expect(readRes.status).toBe(200);
            expect(readRes.body.data.isRead).toBe(true);
          } finally {
            await Notification.deleteMany({ bookingId: bkId });
            await Payment.deleteMany({ bookingId: bkId });
            await Booking.findByIdAndDelete(bkId);
          }
        }
      ),
      { numRuns: 10 }
    );
  });
});
