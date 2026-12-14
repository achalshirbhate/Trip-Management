/**
 * Payment API integration & property tests
 * Requirements: 9.1–9.5
 *
 * Property 26: Payment record integrity
 * Property 27: Booking status set to "paid" after payment
 */
process.env.NODE_ENV = 'test';

const request = require('supertest');
const mongoose = require('mongoose');
const fc = require('fast-check');
const app = require('../server');
const Destination = require('../src/models/Destination');
const Hotel = require('../src/models/Hotel');
const Transportation = require('../src/models/Transportation');
const Booking = require('../src/models/Booking');
const Payment = require('../src/models/Payment');
const Notification = require('../src/models/Notification');
const User = require('../src/models/User');

jest.setTimeout(60000);

const TS = Date.now();
const PREFIX = `jpay_${TS}_`;

let user1Token;
let user1Id;
let user2Token;
let user2Id;
let testDestId;
let testHotelId; // $200/night
let testTransportId; // $125/person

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
    fullName: 'Pay User 1',
    email: `${PREFIX}u1@test.com`,
    phone: '1234567890',
    password: 'password123',
  });
  user1Token = u1.body.token;
  user1Id = u1.body.user._id;

  const u2 = await request(app).post('/api/auth/register').send({
    fullName: 'Pay User 2',
    email: `${PREFIX}u2@test.com`,
    phone: '0987654321',
    password: 'password123',
  });
  user2Token = u2.body.token;
  user2Id = u2.body.user._id;

  const dest = await Destination.create({
    name: `${PREFIX}Tokyo`,
    description: 'Payment test destination',
    country: 'Japan',
    estimatedCost: 3000,
  });
  testDestId = dest._id.toString();

  const h = await Hotel.create({
    name: `${PREFIX}Hotel`,
    destinationId: testDestId,
    pricePerNight: 200,
  });
  testHotelId = h._id.toString();

  const dep = futureDate(30);
  const t = await Transportation.create({
    type: 'flight',
    carrierName: `${PREFIX}Sky`,
    origin: 'London',
    destination: 'Tokyo',
    departureTime: dep,
    arrivalTime: new Date(dep.getTime() + 10 * 3600 * 1000),
    pricePerPerson: 125,
    destinationId: testDestId,
  });
  testTransportId = t._id.toString();
});

afterAll(async () => {
  await Notification.deleteMany({ userId: { $in: [user1Id, user2Id] } });
  await Payment.deleteMany({ userId: { $in: [user1Id, user2Id] } });
  await Booking.deleteMany({ userId: { $in: [user1Id, user2Id] } });
  await Transportation.deleteMany({ carrierName: { $regex: `^${PREFIX}` } });
  await Hotel.deleteMany({ name: { $regex: `^${PREFIX}` } });
  await Destination.deleteMany({ name: { $regex: `^${PREFIX}` } });
  await User.deleteMany({ email: { $regex: `^${PREFIX}` } });
  if (mongoose.connection.readyState === 1) await mongoose.disconnect();
});

// ── Unauthorized access ───────────────────────────────────────────────────────
describe('Authentication enforcement (401)', () => {
  test('all payment routes return 401 without JWT', async () => {
    const fakeId = new mongoose.Types.ObjectId().toString();
    const calls = [
      request(app).post('/api/payments/create').send({}),
      request(app).post('/api/payments/verify').send({}),
      request(app).get(`/api/payments/${fakeId}`),
      request(app).get(`/api/payments/booking/${fakeId}`),
    ];
    const results = await Promise.all(calls);
    results.forEach((r) => expect(r.status).toBe(401));
  });
});

// ── Payment create, verify, retrieve, security ────────────────────────────────
describe('POST /api/payments/create & /verify & GET endpoints', () => {
  let bookingId;
  let paymentId;

  beforeAll(async () => {
    const res = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        bookingType: 'hotel',
        hotelId: testHotelId,
        checkIn: futureDate(15).toISOString(),
        checkOut: futureDate(18).toISOString(), // 3 nights * $200 = $600
        guests: 2,
      });
    bookingId = res.body.data._id;
  });

  afterAll(async () => {
    await Payment.deleteMany({ bookingId });
    await Booking.findByIdAndDelete(bookingId);
  });

  test('rejects client-tampered amount on POST /api/payments/create -> 400', async () => {
    const res = await request(app)
      .post('/api/payments/create')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        bookingId,
        amount: 1, // tampered!
        cardHolderName: 'Pay User 1',
        cardLastFour: '4242',
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('enforces booking ownership on POST /api/payments/create -> 404 for another user', async () => {
    const res = await request(app)
      .post('/api/payments/create')
      .set('Authorization', `Bearer ${user2Token}`)
      .send({
        bookingId,
        cardHolderName: 'Attacker',
        cardLastFour: '4242',
      });
    expect(res.status).toBe(404);
  });

  test('creates pending payment using backend booking total and never stores raw card data', async () => {
    const rawCard = '4111222233334444';
    const res = await request(app)
      .post('/api/payments/create')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        bookingId,
        cardHolderName: 'Pay User 1',
        cardNumber: rawCard,
        cvv: '999',
        expiry: '12/30',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.demoMode).toBe(true);
    const p = res.body.data;
    paymentId = p._id;

    expect(p.amount).toBe(600);
    expect(p.status).toBe('pending');
    expect(p.cardLastFour).toBe('4444');
    expect(p.confirmationNumber).toMatch(/^WW-PAY-/);
    expect(p.transactionRef).toMatch(/^TXN-/);

    // Ensure raw card data, cvv, and expiry are never stored in MongoDB
    const dbDoc = await Payment.findById(paymentId).lean();
    const { _id, bookingId: _bId, userId: _uId, createdAt, updatedAt, ...payloadFields } = dbDoc;
    const serialized = JSON.stringify(payloadFields);
    expect(serialized).not.toContain(rawCard);
    expect(serialized).not.toContain('999');
    expect(serialized).not.toContain('12/30');
    expect(dbDoc.cardNumber).toBeUndefined();
    expect(dbDoc.cvv).toBeUndefined();
    expect(dbDoc.expiry).toBeUndefined();
  });

  test('prevents duplicate pending payment creation for same booking -> 409', async () => {
    const res = await request(app)
      .post('/api/payments/create')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        bookingId,
        cardHolderName: 'Pay User 1',
        cardLastFour: '4444',
      });

    expect(res.status).toBe(409);
  });

  test('verifies pending payment on backend, updates booking to paid, creates notification', async () => {
    const res = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ paymentId, bookingId });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('confirmed');
    expect(res.body.data.verifiedAt).toBeTruthy();
    expect(res.body.confirmationNumber).toMatch(/^WW-PAY-/);
    expect(res.body.booking.status).toBe('paid');
    expect(res.body.booking.paymentStatus).toBe('paid');

    // Verify MongoDB persistence
    const dbBooking = await Booking.findById(bookingId);
    expect(dbBooking.status).toBe('paid');
    expect(dbBooking.paymentStatus).toBe('paid');

    const notif = await Notification.findOne({ bookingId, userId: user1Id, type: 'booking_confirmed' });
    expect(notif).toBeTruthy();
  });

  test('prevents duplicate verification or creating another payment after booking is paid -> 409', async () => {
    const verifyAgain = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ paymentId, bookingId });
    expect(verifyAgain.status).toBe(409);

    const createAgain = await request(app)
      .post('/api/payments/create')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ bookingId, cardHolderName: 'Pay User 1', cardLastFour: '4444' });
    expect(createAgain.status).toBe(409);
  });

  test('GET /api/payments/:id and /booking/:bookingId return payment and enforce ownership', async () => {
    const getOne = await request(app)
      .get(`/api/payments/${paymentId}`)
      .set('Authorization', `Bearer ${user1Token}`);
    expect(getOne.status).toBe(200);
    expect(getOne.body.data._id).toBe(paymentId);

    const getOneOther = await request(app)
      .get(`/api/payments/${paymentId}`)
      .set('Authorization', `Bearer ${user2Token}`);
    expect(getOneOther.status).toBe(404);

    const getByBk = await request(app)
      .get(`/api/payments/booking/${bookingId}`)
      .set('Authorization', `Bearer ${user1Token}`);
    expect(getByBk.status).toBe(200);
    expect(getByBk.body.confirmedPayment._id).toBe(paymentId);

    const getByBkOther = await request(app)
      .get(`/api/payments/booking/${bookingId}`)
      .set('Authorization', `Bearer ${user2Token}`);
    expect(getByBkOther.status).toBe(404);
  });
});

// ── Payment failure & retry flow ──────────────────────────────────────────────
describe('Payment failure, retry, and cancelled-booking guards', () => {
  let bookingId;

  beforeAll(async () => {
    const res = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        bookingType: 'transportation',
        transportationId: testTransportId,
        travelers: 2, // 2 * 125 = 250
      });
    bookingId = res.body.data._id;
  });

  afterAll(async () => {
    await Payment.deleteMany({ bookingId });
    await Booking.findByIdAndDelete(bookingId);
  });

  test('handles simulated payment failure and allows retry on new payment attempt', async () => {
    const c1 = await request(app)
      .post('/api/payments/create')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ bookingId, cardHolderName: 'Fail User', cardLastFour: '0000' });
    expect(c1.status).toBe(201);
    const failedPayId = c1.body.data._id;

    const v1 = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ paymentId: failedPayId, bookingId });
    expect(v1.status).toBe(400);
    expect(v1.body.success).toBe(false);
    expect(v1.body.data.status).toBe('failed');
    expect(v1.body.booking.paymentStatus).toBe('failed');
    expect(v1.body.booking.status).toBe('pending');

    // Cannot verify an already-failed payment
    const vAgain = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ paymentId: failedPayId, bookingId });
    expect(vAgain.status).toBe(400);

    // Retry with valid card succeeds
    const c2 = await request(app)
      .post('/api/payments/create')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ bookingId, cardHolderName: 'Retry User', cardLastFour: '4242' });
    expect(c2.status).toBe(201);

    const v2 = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ paymentId: c2.body.data._id, bookingId });
    expect(v2.status).toBe(200);
    expect(v2.body.data.status).toBe('confirmed');
    expect(v2.body.booking.paymentStatus).toBe('paid');
  });

  test('rejects payment creation for cancelled booking -> 400', async () => {
    const bkRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${user2Token}`)
      .send({
        bookingType: 'hotel',
        hotelId: testHotelId,
        checkIn: futureDate(50).toISOString(),
        checkOut: futureDate(52).toISOString(),
        guests: 1,
      });
    const cancelBkId = bkRes.body.data._id;

    await request(app)
      .patch(`/api/bookings/${cancelBkId}/cancel`)
      .set('Authorization', `Bearer ${user2Token}`);

    const payRes = await request(app)
      .post('/api/payments/create')
      .set('Authorization', `Bearer ${user2Token}`)
      .send({ bookingId: cancelBkId, cardHolderName: 'Test', cardLastFour: '4242' });
    expect(payRes.status).toBe(400);

    await Booking.findByIdAndDelete(cancelBkId);
  });
});

// ── Property-Based Tests (fast-check) ─────────────────────────────────────────
describe('Property-based payment tests', () => {
  // Feature: travel-planning-booking, Property 26: Payment record integrity
  // Feature: travel-planning-booking, Property 27: Booking status set to "paid" after payment
  test('Properties 26 & 27: Confirmed payment stores confirmationNumber & amount, omits raw card, and marks booking paid', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 1, max: 5 }),
        fc.stringMatching(/^\d{16}$/).filter((s) => !s.endsWith('0000')),
        async (nights, rawCard) => {
          const bkRes = await request(app)
            .post('/api/bookings')
            .set('Authorization', `Bearer ${user2Token}`)
            .send({
              bookingType: 'hotel',
              hotelId: testHotelId,
              checkIn: futureDate(80).toISOString(),
              checkOut: futureDate(80 + nights).toISOString(),
              guests: 1,
            });
          expect(bkRes.status).toBe(201);
          const bkId = bkRes.body.data._id;
          const expectedTotal = 200 * nights;

          try {
            const createRes = await request(app)
              .post('/api/payments/create')
              .set('Authorization', `Bearer ${user2Token}`)
              .send({
                bookingId: bkId,
                cardHolderName: 'PBT Traveler',
                cardNumber: rawCard,
                cvv: '123',
              });
            expect(createRes.status).toBe(201);
            const payId = createRes.body.data._id;

            const verifyRes = await request(app)
              .post('/api/payments/verify')
              .set('Authorization', `Bearer ${user2Token}`)
              .send({ paymentId: payId, bookingId: bkId });
            expect(verifyRes.status).toBe(200);

            const dbPayment = await Payment.findById(payId).lean();
            expect(dbPayment.status).toBe('confirmed');
            expect(dbPayment.amount).toBe(expectedTotal);
            expect(dbPayment.confirmationNumber).toBeTruthy();
            expect(JSON.stringify(dbPayment)).not.toContain(rawCard);

            const dbBooking = await Booking.findById(bkId).lean();
            expect(dbBooking.paymentStatus).toBe('paid');
            expect(dbBooking.status).toBe('paid');
          } finally {
            await Payment.deleteMany({ bookingId: bkId });
            await Booking.findByIdAndDelete(bkId);
          }
        }
      ),
      { numRuns: 10 }
    );
  });
});
