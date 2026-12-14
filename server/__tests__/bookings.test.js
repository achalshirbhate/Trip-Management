/**
 * Booking API integration & property tests
 * Requirements: 5.4, 5.5, 6.4, 6.5, 10.1–10.6
 *
 * Property 18: Transportation total price calculation
 * Property 20: Hotel total price calculation
 * Property 21: Booking creation round-trip
 * Property 28: Bookings list completeness and categorization
 * Property 29: Booking cancellation rules
 */
process.env.NODE_ENV = 'test';

const request = require('supertest');
const mongoose = require('mongoose');
const fc = require('fast-check');
const app = require('../server');
const Destination = require('../src/models/Destination');
const Hotel = require('../src/models/Hotel');
const Transportation = require('../src/models/Transportation');
const Trip = require('../src/models/Trip');
const Booking = require('../src/models/Booking');
const Payment = require('../src/models/Payment');
const Notification = require('../src/models/Notification');
const User = require('../src/models/User');
const { calculateNights } = require('../src/controllers/bookingController');

jest.setTimeout(60000);

const TS = Date.now();
const PREFIX = `jbk_${TS}_`;

let user1Token;
let user1Id;
let user2Token;
let user2Id;
let testDestId;
let testHotelId; // $150/night
let testHotel2Id; // $220/night
let zeroTransportId; // $0/person
let testTransportId; // $85/person
let pastTransportId; // past departure
let user1TripId;
let user2TripId;

const futureDate = (days) => {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
};

const pastDate = (days) => {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - days);
  return d;
};

beforeAll(async () => {
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(process.env.MONGO_URI);
  }

  const u1 = await request(app).post('/api/auth/register').send({
    fullName: 'Booking User 1',
    email: `${PREFIX}u1@test.com`,
    phone: '1234567890',
    password: 'password123',
  });
  user1Token = u1.body.token;
  user1Id = u1.body.user._id;

  const u2 = await request(app).post('/api/auth/register').send({
    fullName: 'Booking User 2',
    email: `${PREFIX}u2@test.com`,
    phone: '0987654321',
    password: 'password123',
  });
  user2Token = u2.body.token;
  user2Id = u2.body.user._id;

  const dest = await Destination.create({
    name: `${PREFIX}Paris`,
    description: 'Booking test destination',
    country: 'France',
    estimatedCost: 2500,
  });
  testDestId = dest._id.toString();

  const h1 = await Hotel.create({
    name: `${PREFIX}Hotel_One`,
    destinationId: testDestId,
    starRating: 4,
    pricePerNight: 150,
    facilities: ['WiFi', 'Pool'],
  });
  testHotelId = h1._id.toString();

  const h2 = await Hotel.create({
    name: `${PREFIX}Hotel_Two`,
    destinationId: testDestId,
    starRating: 5,
    pricePerNight: 220,
    facilities: ['Spa'],
  });
  testHotel2Id = h2._id.toString();

  const dep1 = futureDate(20);
  const arr1 = new Date(dep1.getTime() + 3 * 3600 * 1000);
  const t1 = await Transportation.create({
    type: 'flight',
    carrierName: `${PREFIX}AirTest`,
    origin: 'London',
    destination: 'Paris',
    departureTime: dep1,
    arrivalTime: arr1,
    pricePerPerson: 85,
    destinationId: testDestId,
  });
  testTransportId = t1._id.toString();

  const tZero = await Transportation.create({
    type: 'bus',
    carrierName: `${PREFIX}FreeShuttle`,
    origin: 'Airport',
    destination: 'City Center',
    departureTime: futureDate(22),
    arrivalTime: new Date(futureDate(22).getTime() + 3600 * 1000),
    pricePerPerson: 0,
    destinationId: testDestId,
  });
  zeroTransportId = tZero._id.toString();

  const tPast = await Transportation.create({
    type: 'train',
    carrierName: `${PREFIX}PastTrain`,
    origin: 'London',
    destination: 'Paris',
    departureTime: pastDate(5),
    arrivalTime: new Date(pastDate(5).getTime() + 2 * 3600 * 1000),
    pricePerPerson: 60,
    destinationId: testDestId,
  });
  pastTransportId = tPast._id.toString();

  const trip1 = await Trip.create({
    userId: user1Id,
    destinationId: testDestId,
    title: `${PREFIX}Trip1`,
    departureDate: futureDate(15),
    returnDate: futureDate(25),
    travelers: 2,
    budget: 3000,
  });
  user1TripId = trip1._id.toString();

  const trip2 = await Trip.create({
    userId: user2Id,
    destinationId: testDestId,
    title: `${PREFIX}Trip2`,
    departureDate: futureDate(15),
    returnDate: futureDate(25),
    travelers: 1,
    budget: 1500,
  });
  user2TripId = trip2._id.toString();
});

afterAll(async () => {
  await Notification.deleteMany({ userId: { $in: [user1Id, user2Id] } });
  await Payment.deleteMany({ userId: { $in: [user1Id, user2Id] } });
  await Booking.deleteMany({ userId: { $in: [user1Id, user2Id] } });
  await Trip.deleteMany({ title: { $regex: `^${PREFIX}` } });
  await Transportation.deleteMany({ carrierName: { $regex: `^${PREFIX}` } });
  await Hotel.deleteMany({ name: { $regex: `^${PREFIX}` } });
  await Destination.deleteMany({ name: { $regex: `^${PREFIX}` } });
  await User.deleteMany({ email: { $regex: `^${PREFIX}` } });
  if (mongoose.connection.readyState === 1) await mongoose.disconnect();
});

// ── Unauthorized access ───────────────────────────────────────────────────────
describe('Authentication enforcement (401)', () => {
  test('all booking routes return 401 without JWT', async () => {
    const fakeId = new mongoose.Types.ObjectId().toString();
    const calls = [
      request(app).post('/api/bookings').send({}),
      request(app).get('/api/bookings'),
      request(app).get(`/api/bookings/${fakeId}`),
      request(app).put(`/api/bookings/${fakeId}`).send({}),
      request(app).patch(`/api/bookings/${fakeId}/cancel`),
    ];
    const results = await Promise.all(calls);
    results.forEach((r) => expect(r.status).toBe(401));
  });
});

// ── Hotel booking creation ────────────────────────────────────────────────────
describe('POST /api/bookings — Hotel bookings', () => {
  let createdHotelBookingId;

  test('creates a hotel booking, links trip, stores travelerDetails, ignores tampered totalPrice', async () => {
    const checkIn = futureDate(10).toISOString();
    const checkOut = futureDate(14).toISOString(); // 4 nights * $150 = $600

    const res = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        bookingType: 'hotel',
        hotelId: testHotelId,
        checkIn,
        checkOut,
        guests: 2,
        tripId: user1TripId,
        totalPrice: 1, // tampering attempt — must be ignored!
        travelerDetails: {
          fullName: 'Alice Traveler',
          email: 'alice@example.com',
          phone: '1234567890',
          specialRequests: 'Late check-in',
        },
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    const bk = res.body.data;
    createdHotelBookingId = bk._id;

    expect(bk.bookingType).toBe('hotel');
    expect(bk.hotelId._id).toBe(testHotelId);
    expect(bk.tripId._id).toBe(user1TripId);
    expect(bk.guests).toBe(2);
    expect(bk.nights).toBe(4);
    expect(bk.totalPrice).toBe(600);
    expect(bk.status).toBe('pending');
    expect(bk.paymentStatus).toBe('unpaid');
    expect(bk.confirmationNumber).toMatch(/^WW-BK-/);
    expect(bk.category).toBe('upcoming');
    expect(bk.travelerDetails.fullName).toBe('Alice Traveler');
  });

  test('prevents duplicate overlapping hotel booking for same user -> 409', async () => {
    const res = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        bookingType: 'hotel',
        hotelId: testHotelId,
        checkIn: futureDate(12).toISOString(),
        checkOut: futureDate(16).toISOString(),
        guests: 1,
      });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  test('allows non-overlapping hotel booking for same hotel and user -> 201', async () => {
    const res = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        bookingType: 'hotel',
        hotelId: testHotelId,
        checkIn: futureDate(30).toISOString(),
        checkOut: futureDate(32).toISOString(),
        guests: 1,
      });

    expect(res.status).toBe(201);
    expect(res.body.data.totalPrice).toBe(300);
    await Booking.findByIdAndDelete(res.body.data._id);
  });

  test('rejects linking a trip owned by another user -> 404', async () => {
    const res = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        bookingType: 'hotel',
        hotelId: testHotel2Id,
        checkIn: futureDate(10).toISOString(),
        checkOut: futureDate(12).toISOString(),
        guests: 2,
        tripId: user2TripId,
      });

    expect(res.status).toBe(404);
  });

  afterAll(async () => {
    if (createdHotelBookingId) await Booking.findByIdAndDelete(createdHotelBookingId);
  });
});

// ── Transportation booking creation ───────────────────────────────────────────
describe('POST /api/bookings — Transportation bookings', () => {
  let createdTransportBookingId;

  test('creates a transportation booking and calculates pricePerPerson * travelers on backend', async () => {
    const res = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        bookingType: 'transportation',
        transportationId: testTransportId,
        travelers: 3,
        tripId: user1TripId,
        totalPrice: 0.01, // tampering attempt — must be ignored!
      });

    expect(res.status).toBe(201);
    const bk = res.body.data;
    createdTransportBookingId = bk._id;

    expect(bk.bookingType).toBe('transportation');
    expect(bk.transportationId._id).toBe(testTransportId);
    expect(bk.travelers).toBe(3);
    expect(bk.totalPrice).toBe(255); // 85 * 3
    expect(bk.status).toBe('pending');
    expect(bk.paymentStatus).toBe('unpaid');
    expect(bk.confirmationNumber).toMatch(/^WW-BK-/);
  });

  test('handles $0.00 per-person transportation yielding $0.00 total', async () => {
    const res = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        bookingType: 'transportation',
        transportationId: zeroTransportId,
        travelers: 4,
      });

    expect(res.status).toBe(201);
    expect(res.body.data.totalPrice).toBe(0);
    await Booking.findByIdAndDelete(res.body.data._id);
  });

  test('prevents duplicate active transportation booking -> 409', async () => {
    const res = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        bookingType: 'transportation',
        transportationId: testTransportId,
        travelers: 1,
      });
    expect(res.status).toBe(409);
  });

  afterAll(async () => {
    if (createdTransportBookingId) await Booking.findByIdAndDelete(createdTransportBookingId);
  });
});

// ── Invalid booking requests ──────────────────────────────────────────────────
describe('POST /api/bookings — Validation errors', () => {
  test('rejects invalid bookingType -> 400', async () => {
    const res = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ bookingType: 'cruise' });
    expect(res.status).toBe(400);
  });

  test('rejects hotel booking with past checkIn date -> 400', async () => {
    const res = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        bookingType: 'hotel',
        hotelId: testHotelId,
        checkIn: pastDate(3).toISOString(),
        checkOut: futureDate(2).toISOString(),
        guests: 1,
      });
    expect(res.status).toBe(400);
  });

  test('rejects hotel booking where checkOut <= checkIn -> 400', async () => {
    const res = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        bookingType: 'hotel',
        hotelId: testHotelId,
        checkIn: futureDate(10).toISOString(),
        checkOut: futureDate(10).toISOString(),
        guests: 1,
      });
    expect(res.status).toBe(400);
  });

  test('rejects hotel booking with guests < 1 -> 400', async () => {
    const res = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        bookingType: 'hotel',
        hotelId: testHotelId,
        checkIn: futureDate(10).toISOString(),
        checkOut: futureDate(12).toISOString(),
        guests: 0,
      });
    expect(res.status).toBe(400);
  });

  test('rejects non-existent hotelId -> 404', async () => {
    const res = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        bookingType: 'hotel',
        hotelId: new mongoose.Types.ObjectId().toString(),
        checkIn: futureDate(10).toISOString(),
        checkOut: futureDate(12).toISOString(),
        guests: 1,
      });
    expect(res.status).toBe(404);
  });

  test('rejects transportation booking with travelers < 1 -> 400', async () => {
    const res = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        bookingType: 'transportation',
        transportationId: testTransportId,
        travelers: 0,
      });
    expect(res.status).toBe(400);
  });

  test('rejects past transportation departure -> 400', async () => {
    const res = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        bookingType: 'transportation',
        transportationId: pastTransportId,
        travelers: 1,
      });
    expect(res.status).toBe(400);
  });

  test('rejects invalid travelerDetails email/phone -> 400', async () => {
    const res = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        bookingType: 'hotel',
        hotelId: testHotel2Id,
        checkIn: futureDate(10).toISOString(),
        checkOut: futureDate(12).toISOString(),
        guests: 1,
        travelerDetails: { email: 'not-an-email', phone: 'abc' },
      });
    expect(res.status).toBe(400);
  });
});

// ── Retrieval, Ownership, Update & Cancellation ───────────────────────────────
describe('GET / PUT / PATCH bookings & ownership isolation', () => {
  let u1HotelBkId;
  let u1PastBkId;
  let u2HotelBkId;

  beforeAll(async () => {
    const r1 = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        bookingType: 'hotel',
        hotelId: testHotel2Id,
        checkIn: futureDate(40).toISOString(),
        checkOut: futureDate(42).toISOString(),
        guests: 2,
        tripId: user1TripId,
      });
    u1HotelBkId = r1.body.data._id;

    // Seed a past booking directly in DB to verify past categorization and cancellation block
    const pastBk = await Booking.create({
      userId: user1Id,
      bookingType: 'hotel',
      hotelId: testHotel2Id,
      checkIn: pastDate(10),
      checkOut: pastDate(7),
      travelDate: pastDate(10),
      guests: 1,
      totalPrice: 660,
      status: 'paid',
      paymentStatus: 'paid',
      confirmationNumber: `WW-BK-PAST${TS}`,
    });
    u1PastBkId = pastBk._id.toString();

    const r2 = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${user2Token}`)
      .send({
        bookingType: 'hotel',
        hotelId: testHotelId,
        checkIn: futureDate(40).toISOString(),
        checkOut: futureDate(43).toISOString(),
        guests: 1,
      });
    u2HotelBkId = r2.body.data._id;
  });

  afterAll(async () => {
    await Booking.deleteMany({ _id: { $in: [u1HotelBkId, u1PastBkId, u2HotelBkId].filter(Boolean) } });
  });

  test('GET /api/bookings returns only authenticated user bookings with category metadata', async () => {
    const res = await request(app)
      .get('/api/bookings?limit=100')
      .set('Authorization', `Bearer ${user1Token}`);

    expect(res.status).toBe(200);
    const ids = res.body.data.map((b) => b._id);
    expect(ids).toContain(u1HotelBkId);
    expect(ids).toContain(u1PastBkId);
    expect(ids).not.toContain(u2HotelBkId);

    const upcomingItem = res.body.data.find((b) => b._id === u1HotelBkId);
    const pastItem = res.body.data.find((b) => b._id === u1PastBkId);
    expect(upcomingItem.category).toBe('upcoming');
    expect(pastItem.category).toBe('previous');
  });

  test('GET /api/bookings supports filtering by tripId and category', async () => {
    const res = await request(app)
      .get(`/api/bookings?tripId=${user1TripId}&category=upcoming`)
      .set('Authorization', `Bearer ${user1Token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.every((b) => b.tripId?._id === user1TripId && b.category === 'upcoming')).toBe(true);
  });

  test('GET /api/bookings/:id enforces ownership (404 for another user)', async () => {
    const own = await request(app)
      .get(`/api/bookings/${u1HotelBkId}`)
      .set('Authorization', `Bearer ${user1Token}`);
    expect(own.status).toBe(200);

    const other = await request(app)
      .get(`/api/bookings/${u1HotelBkId}`)
      .set('Authorization', `Bearer ${user2Token}`);
    expect(other.status).toBe(404);
  });

  test('PUT /api/bookings/:id updates dates/guests on unpaid booking and recalculates totalPrice on backend', async () => {
    const res = await request(app)
      .put(`/api/bookings/${u1HotelBkId}`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        checkIn: futureDate(45).toISOString(),
        checkOut: futureDate(49).toISOString(), // 4 nights * $220 = $880
        guests: 3,
      });

    expect(res.status).toBe(200);
    expect(res.body.data.guests).toBe(3);
    expect(res.body.data.nights).toBe(4);
    expect(res.body.data.totalPrice).toBe(880);
  });

  test('PUT /api/bookings/:id rejects restricted field tampering and non-owner access', async () => {
    const tamper = await request(app)
      .put(`/api/bookings/${u1HotelBkId}`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ totalPrice: 1, paymentStatus: 'paid' });
    expect(tamper.status).toBe(400);

    const other = await request(app)
      .put(`/api/bookings/${u1HotelBkId}`)
      .set('Authorization', `Bearer ${user2Token}`)
      .send({ guests: 1 });
    expect(other.status).toBe(404);
  });

  test('PATCH /api/bookings/:id/cancel blocks cancelling a past booking -> 400', async () => {
    const res = await request(app)
      .patch(`/api/bookings/${u1PastBkId}/cancel`)
      .set('Authorization', `Bearer ${user1Token}`);
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/past|passed/i);
  });

  test('PATCH /api/bookings/:id/cancel enforces ownership -> 404 for another user', async () => {
    const res = await request(app)
      .patch(`/api/bookings/${u1HotelBkId}/cancel`)
      .set('Authorization', `Bearer ${user2Token}`);
    expect(res.status).toBe(404);
  });

  test('PATCH /api/bookings/:id/cancel cancels upcoming booking, sets cancelledAt, and blocks double cancel', async () => {
    const res = await request(app)
      .patch(`/api/bookings/${u1HotelBkId}/cancel`)
      .set('Authorization', `Bearer ${user1Token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('cancelled');
    expect(res.body.data.cancelledAt).toBeTruthy();
    expect(res.body.data.category).toBe('previous');

    const again = await request(app)
      .patch(`/api/bookings/${u1HotelBkId}/cancel`)
      .set('Authorization', `Bearer ${user1Token}`);
    expect(again.status).toBe(400);
  });
});

// ── Property-Based Tests (fast-check) ─────────────────────────────────────────
describe('Property-based booking tests', () => {
  // Feature: travel-planning-booking, Property 18: Transportation total price calculation
  test('Property 18: Transportation booking calculates total = pricePerPerson * travelers', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 0, max: 1000 }),
        fc.integer({ min: 1, max: 10 }),
        async (price, travelers) => {
          const t = await Transportation.create({
            type: 'train',
            carrierName: `${PREFIX}PBT_T_${Date.now()}`,
            origin: 'CityA',
            destination: 'CityB',
            departureTime: futureDate(60),
            arrivalTime: new Date(futureDate(60).getTime() + 3600 * 1000),
            pricePerPerson: price,
          });
          try {
            const res = await request(app)
              .post('/api/bookings')
              .set('Authorization', `Bearer ${user1Token}`)
              .send({
                bookingType: 'transportation',
                transportationId: t._id.toString(),
                travelers,
              });
            expect(res.status).toBe(201);
            expect(res.body.data.totalPrice).toBe(price * travelers);
            await Booking.findByIdAndDelete(res.body.data._id);
          } finally {
            await Transportation.findByIdAndDelete(t._id);
          }
        }
      ),
      { numRuns: 15 }
    );
  });

  // Feature: travel-planning-booking, Property 20: Hotel total price calculation
  test('Property 20: Hotel booking calculates total = pricePerNight * nights', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 10, max: 800 }),
        fc.integer({ min: 1, max: 14 }),
        async (rate, nights) => {
          const h = await Hotel.create({
            name: `${PREFIX}PBT_H_${Date.now()}`,
            destinationId: testDestId,
            pricePerNight: rate,
          });
          const checkIn = futureDate(70);
          const checkOut = futureDate(70 + nights);
          try {
            const res = await request(app)
              .post('/api/bookings')
              .set('Authorization', `Bearer ${user1Token}`)
              .send({
                bookingType: 'hotel',
                hotelId: h._id.toString(),
                checkIn: checkIn.toISOString(),
                checkOut: checkOut.toISOString(),
                guests: 2,
              });
            expect(res.status).toBe(201);
            expect(res.body.data.nights).toBe(calculateNights(checkIn, checkOut));
            expect(res.body.data.totalPrice).toBe(rate * nights);
            await Booking.findByIdAndDelete(res.body.data._id);
          } finally {
            await Hotel.findByIdAndDelete(h._id);
          }
        }
      ),
      { numRuns: 15 }
    );
  });

  // Feature: travel-planning-booking, Property 21: Booking creation round-trip
  test('Property 21: Created booking round-trips accurately through GET /api/bookings/:id', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 1, max: 6 }),
        fc.integer({ min: 1, max: 5 }),
        async (nights, guests) => {
          const res = await request(app)
            .post('/api/bookings')
            .set('Authorization', `Bearer ${user2Token}`)
            .send({
              bookingType: 'hotel',
              hotelId: testHotel2Id,
              checkIn: futureDate(90).toISOString(),
              checkOut: futureDate(90 + nights).toISOString(),
              guests,
            });
          expect(res.status).toBe(201);
          const id = res.body.data._id;
          try {
            const fetched = await request(app)
              .get(`/api/bookings/${id}`)
              .set('Authorization', `Bearer ${user2Token}`);
            expect(fetched.status).toBe(200);
            expect(fetched.body.data._id).toBe(id);
            expect(fetched.body.data.totalPrice).toBe(220 * nights);
            expect(fetched.body.data.status).toBe('pending');
          } finally {
            await Booking.findByIdAndDelete(id);
          }
        }
      ),
      { numRuns: 10 }
    );
  });
});
