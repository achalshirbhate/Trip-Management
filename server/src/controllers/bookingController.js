const Booking = require('../models/Booking');
const Hotel = require('../models/Hotel');
const Transportation = require('../models/Transportation');
const Trip = require('../models/Trip');
const Payment = require('../models/Payment');
const { createNotification } = require('../utils/notificationHelper');
const { generateReference } = require('../utils/idGenerator');
const {
  isValidObjectId,
  isValidEmail,
  isValidPhone,
  isDateInPast,
  parsePagination,
} = require('../utils/validators');

const ALLOWED_BOOKING_TYPES = new Set(['hotel', 'transportation']);
const ALLOWED_STATUSES = new Set(['pending', 'confirmed', 'cancelled', 'paid']);
const RESTRICTED_UPDATE_FIELDS = [
  'userId',
  'bookingType',
  'totalPrice',
  'status',
  'paymentStatus',
  'paymentId',
  'confirmationNumber',
  'cancelledAt',
  'hotelId',
  'transportationId',
];

function getStartOfToday() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

/**
 * Calculates integer nights between checkIn and checkOut (both valid Date objects with checkOut > checkIn).
 */
function calculateNights(checkInDate, checkOutDate) {
  const utcIn = Date.UTC(checkInDate.getUTCFullYear(), checkInDate.getUTCMonth(), checkInDate.getUTCDate());
  const utcOut = Date.UTC(checkOutDate.getUTCFullYear(), checkOutDate.getUTCMonth(), checkOutDate.getUTCDate());
  const dayDiff = Math.round((utcOut - utcIn) / 86400000);
  if (dayDiff >= 1) return dayDiff;
  return Math.max(1, Math.ceil((checkOutDate.getTime() - checkInDate.getTime()) / 86400000));
}

/**
 * Populates a Booking query or document consistently.
 */
function applyBookingPopulation(target) {
  return target.populate([
    {
      path: 'hotelId',
      select: 'name destinationId starRating pricePerNight images facilities',
      populate: { path: 'destinationId', select: 'name country' },
    },
    {
      path: 'transportationId',
      select: 'type carrierName origin destination departureTime arrivalTime pricePerPerson destinationId',
    },
    {
      path: 'tripId',
      select: 'title departureDate returnDate destinationId budget status',
      populate: { path: 'destinationId', select: 'name country' },
    },
    {
      path: 'paymentId',
      select: 'confirmationNumber transactionRef amount status paymentMethod cardHolderName cardLastFour verifiedAt isDemo createdAt',
    },
  ]);
}

/**
 * Formats a populated Booking document with categorization metadata (upcoming/previous).
 */
function formatBooking(doc) {
  const obj = doc.toObject ? doc.toObject() : { ...doc };
  const effectiveDate = obj.travelDate || obj.checkIn || obj.transportationId?.departureTime || obj.createdAt;
  const past = effectiveDate ? isDateInPast(effectiveDate) : false;
  obj.category = obj.status === 'cancelled' || past ? 'previous' : 'upcoming';
  obj.isPastTravelDate = past;
  if (obj.bookingType === 'hotel' && obj.checkIn && obj.checkOut) {
    obj.nights = calculateNights(new Date(obj.checkIn), new Date(obj.checkOut));
  }
  return obj;
}

/**
 * Validates optional travelerDetails object; never stores sensitive card fields.
 */
function validateTravelerDetails(travelerDetails) {
  if (travelerDetails === undefined) return { provided: false, data: undefined };
  if (travelerDetails === null || typeof travelerDetails !== 'object' || Array.isArray(travelerDetails)) {
    return { provided: true, error: 'travelerDetails must be an object', fields: ['travelerDetails'] };
  }

  const errors = [];
  const fields = [];
  const clean = {};

  if (travelerDetails.fullName !== undefined) {
    if (typeof travelerDetails.fullName !== 'string') {
      errors.push('travelerDetails.fullName must be a string');
      fields.push('travelerDetails.fullName');
    } else {
      clean.fullName = travelerDetails.fullName.trim();
    }
  }

  if (travelerDetails.email !== undefined) {
    if (typeof travelerDetails.email !== 'string') {
      errors.push('travelerDetails.email must be a string');
      fields.push('travelerDetails.email');
    } else if (travelerDetails.email.trim() !== '' && !isValidEmail(travelerDetails.email)) {
      errors.push('travelerDetails.email must be a valid email address');
      fields.push('travelerDetails.email');
    } else {
      clean.email = travelerDetails.email.trim().toLowerCase();
    }
  }

  if (travelerDetails.phone !== undefined) {
    if (typeof travelerDetails.phone !== 'string') {
      errors.push('travelerDetails.phone must be a string');
      fields.push('travelerDetails.phone');
    } else if (travelerDetails.phone.trim() !== '' && !isValidPhone(travelerDetails.phone)) {
      errors.push('travelerDetails.phone must be 7-15 digits');
      fields.push('travelerDetails.phone');
    } else {
      clean.phone = travelerDetails.phone.trim();
    }
  }

  if (travelerDetails.specialRequests !== undefined) {
    if (typeof travelerDetails.specialRequests !== 'string') {
      errors.push('travelerDetails.specialRequests must be a string');
      fields.push('travelerDetails.specialRequests');
    } else {
      clean.specialRequests = travelerDetails.specialRequests.trim();
    }
  }

  if (errors.length > 0) {
    return { provided: true, error: errors.join(', '), fields };
  }
  return { provided: true, data: clean };
}

/**
 * Verifies an optional tripId exists and belongs to the authenticated user.
 */
async function verifyOwnedTrip(tripId, userId) {
  if (tripId === undefined || tripId === null || tripId === '') {
    return { provided: false, tripId: null };
  }
  if (!isValidObjectId(tripId)) {
    return { provided: true, status: 400, message: 'Invalid tripId format', fields: ['tripId'] };
  }
  const trip = await Trip.findOne({ _id: tripId, userId });
  if (!trip) {
    return { provided: true, status: 404, message: 'Trip not found', fields: ['tripId'] };
  }
  if (trip.status === 'cancelled') {
    return { provided: true, status: 400, message: 'Cannot link a booking to a cancelled trip', fields: ['tripId'] };
  }
  return { provided: true, tripId: trip._id };
}

/**
 * Safely creates a notification without failing the primary booking/cancellation operation.
 */
async function createSafeNotification({ userId, message, type, bookingId }) {
  return createNotification({ userId, message, type, bookingId });
}

/**
 * POST /api/bookings
 * Creates a hotel or transportation booking for the authenticated user.
 * Calculates total price strictly on the backend from MongoDB records.
 */
async function create(req, res, next) {
  try {
    const {
      bookingType,
      hotelId,
      checkIn,
      checkOut,
      guests,
      transportationId,
      travelers,
      tripId,
      travelerDetails,
    } = req.body;

    if (!bookingType || !ALLOWED_BOOKING_TYPES.has(bookingType)) {
      return res.status(400).json({
        success: false,
        message: 'bookingType must be either "hotel" or "transportation"',
        fields: ['bookingType'],
      });
    }

    const tripCheck = await verifyOwnedTrip(tripId, req.user._id);
    if (tripCheck.status) {
      return res.status(tripCheck.status).json({
        success: false,
        message: tripCheck.message,
        fields: tripCheck.fields,
      });
    }

    const travelerCheck = validateTravelerDetails(travelerDetails);
    if (travelerCheck.error) {
      return res.status(400).json({
        success: false,
        message: travelerCheck.error,
        fields: travelerCheck.fields,
      });
    }

    const bookingPayload = {
      userId: req.user._id,
      bookingType,
      tripId: tripCheck.tripId,
      confirmationNumber: generateReference('WW-BK', 4),
      status: 'pending',
      paymentStatus: 'unpaid',
      ...(travelerCheck.provided ? { travelerDetails: travelerCheck.data } : {}),
    };

    if (bookingType === 'hotel') {
      const errors = [];
      const fields = [];

      if (!hotelId || !isValidObjectId(hotelId)) {
        errors.push('Valid hotelId is required');
        fields.push('hotelId');
      }

      let checkInDate = null;
      let checkOutDate = null;

      if (!checkIn) {
        errors.push('checkIn date is required');
        fields.push('checkIn');
      } else {
        checkInDate = new Date(checkIn);
        if (Number.isNaN(checkInDate.getTime())) {
          errors.push('checkIn is not a valid date');
          fields.push('checkIn');
          checkInDate = null;
        } else if (isDateInPast(checkInDate)) {
          errors.push('checkIn date cannot be in the past');
          fields.push('checkIn');
        }
      }

      if (!checkOut) {
        errors.push('checkOut date is required');
        fields.push('checkOut');
      } else {
        checkOutDate = new Date(checkOut);
        if (Number.isNaN(checkOutDate.getTime())) {
          errors.push('checkOut is not a valid date');
          fields.push('checkOut');
          checkOutDate = null;
        } else if (checkInDate && checkOutDate <= checkInDate) {
          errors.push('checkOut date must be after checkIn date');
          fields.push('checkOut');
        }
      }

      const guestsNum = Number(guests);
      if (guests === undefined || guests === null || guests === '') {
        errors.push('guests is required');
        fields.push('guests');
      } else if (!Number.isInteger(guestsNum) || guestsNum < 1) {
        errors.push('guests must be a positive integer');
        fields.push('guests');
      }

      if (errors.length > 0) {
        return res.status(400).json({ success: false, message: errors.join(', '), fields });
      }

      const hotel = await Hotel.findOne({ _id: hotelId, isActive: true });
      if (!hotel) {
        return res.status(404).json({
          success: false,
          message: 'Hotel not found or unavailable',
          fields: ['hotelId'],
        });
      }

      // Prevent duplicate overlapping hotel booking for the same user
      const duplicateHotel = await Booking.findOne({
        userId: req.user._id,
        bookingType: 'hotel',
        hotelId: hotel._id,
        status: { $ne: 'cancelled' },
        checkIn: { $lt: checkOutDate },
        checkOut: { $gt: checkInDate },
      });
      if (duplicateHotel) {
        return res.status(409).json({
          success: false,
          message: 'You already have an active booking for this hotel during the selected dates',
          fields: ['hotelId', 'checkIn', 'checkOut'],
        });
      }

      const nights = calculateNights(checkInDate, checkOutDate);
      bookingPayload.hotelId = hotel._id;
      bookingPayload.checkIn = checkInDate;
      bookingPayload.checkOut = checkOutDate;
      bookingPayload.guests = guestsNum;
      bookingPayload.travelDate = checkInDate;
      bookingPayload.totalPrice = Number((hotel.pricePerNight * nights).toFixed(2));
    } else {
      // transportation
      const errors = [];
      const fields = [];

      if (!transportationId || !isValidObjectId(transportationId)) {
        errors.push('Valid transportationId is required');
        fields.push('transportationId');
      }

      const travelersNum = Number(travelers);
      if (travelers === undefined || travelers === null || travelers === '') {
        errors.push('travelers is required');
        fields.push('travelers');
      } else if (!Number.isInteger(travelersNum) || travelersNum < 1) {
        errors.push('travelers must be a positive integer');
        fields.push('travelers');
      }

      if (errors.length > 0) {
        return res.status(400).json({ success: false, message: errors.join(', '), fields });
      }

      const transport = await Transportation.findOne({ _id: transportationId, isActive: true });
      if (!transport) {
        return res.status(404).json({
          success: false,
          message: 'Transportation option not found or unavailable',
          fields: ['transportationId'],
        });
      }

      if (isDateInPast(transport.departureTime)) {
        return res.status(400).json({
          success: false,
          message: 'Cannot book transportation with a past departure date',
          fields: ['transportationId'],
        });
      }

      // Prevent duplicate active transportation booking for the same user and schedule
      const duplicateTransport = await Booking.findOne({
        userId: req.user._id,
        bookingType: 'transportation',
        transportationId: transport._id,
        status: { $ne: 'cancelled' },
      });
      if (duplicateTransport) {
        return res.status(409).json({
          success: false,
          message: 'You already have an active booking for this transportation option',
          fields: ['transportationId'],
        });
      }

      bookingPayload.transportationId = transport._id;
      bookingPayload.travelers = travelersNum;
      bookingPayload.travelDate = transport.departureTime;
      bookingPayload.totalPrice = Number((transport.pricePerPerson * travelersNum).toFixed(2));
    }

    const created = await Booking.create(bookingPayload);
    const populated = await applyBookingPopulation(Booking.findById(created._id));

    return res.status(201).json({
      success: true,
      data: formatBooking(populated),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/bookings
 * Lists bookings belonging to the authenticated user.
 * Supports optional query params: tripId, bookingType, status, category (upcoming|previous), page, limit.
 */
async function list(req, res, next) {
  try {
    const pagination = parsePagination(req.query, 20, 100);
    if (pagination.error) {
      return res.status(400).json({
        success: false,
        message: pagination.error,
        fields: [pagination.field],
      });
    }

    const { tripId, bookingType, status, category } = req.query;
    const filter = { userId: req.user._id };

    if (tripId !== undefined && tripId !== '') {
      if (!isValidObjectId(tripId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid tripId format',
          fields: ['tripId'],
        });
      }
      filter.tripId = tripId;
    }

    if (bookingType !== undefined && bookingType !== '') {
      if (!ALLOWED_BOOKING_TYPES.has(bookingType)) {
        return res.status(400).json({
          success: false,
          message: 'bookingType must be hotel or transportation',
          fields: ['bookingType'],
        });
      }
      filter.bookingType = bookingType;
    }

    if (status !== undefined && status !== '') {
      if (!ALLOWED_STATUSES.has(status)) {
        return res.status(400).json({
          success: false,
          message: `status must be one of: ${Array.from(ALLOWED_STATUSES).join(', ')}`,
          fields: ['status'],
        });
      }
      filter.status = status;
    }

    if (category !== undefined && category !== '') {
      const todayStart = getStartOfToday();
      if (category === 'upcoming') {
        filter.status = filter.status ? filter.status : { $ne: 'cancelled' };
        if (filter.status === 'cancelled') {
          // Contradiction: cancelled bookings belong to previous
          return res.status(200).json({
            success: true,
            data: [],
            pagination: { total: 0, page: pagination.page, limit: pagination.limit, pages: 0 },
          });
        }
        filter.$or = [
          { travelDate: { $gte: todayStart } },
          { travelDate: null, checkIn: { $gte: todayStart } },
        ];
      } else if (category === 'previous') {
        filter.$or = [
          { status: 'cancelled' },
          { travelDate: { $lt: todayStart } },
          { travelDate: null, checkIn: { $lt: todayStart } },
        ];
      } else {
        return res.status(400).json({
          success: false,
          message: 'category must be upcoming or previous',
          fields: ['category'],
        });
      }
    }

    const { page, limit, skip } = pagination;

    const [bookings, total] = await Promise.all([
      applyBookingPopulation(
        Booking.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit)
      ),
      Booking.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      data: bookings.map(formatBooking),
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/bookings/:id
 * Returns a single booking owned by the authenticated user.
 */
async function getById(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid booking ID format',
        fields: ['id'],
      });
    }

    const booking = await applyBookingPopulation(
      Booking.findOne({ _id: req.params.id, userId: req.user._id })
    );

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    return res.status(200).json({
      success: true,
      data: formatBooking(booking),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/bookings/:id
 * Updates permitted fields of an owned booking.
 * - Rejects updates to cancelled bookings or restricted fields (totalPrice, paymentStatus, status, etc.).
 * - Rejects price-affecting changes (dates, guests, travelers) if already paid.
 * - Recalculates totalPrice on the backend when dates/guests/travelers change on unpaid bookings.
 */
async function update(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid booking ID format',
        fields: ['id'],
      });
    }

    const restricted = RESTRICTED_UPDATE_FIELDS.filter((f) => req.body[f] !== undefined);
    if (restricted.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot directly modify restricted fields: ${restricted.join(', ')}`,
        fields: restricted,
      });
    }

    const booking = await Booking.findOne({ _id: req.params.id, userId: req.user._id });
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    if (booking.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Cancelled bookings cannot be modified',
      });
    }

    const { checkIn, checkOut, guests, travelers, tripId, travelerDetails } = req.body;
    const isPaid = booking.paymentStatus === 'paid' || booking.status === 'paid';

    if (
      isPaid &&
      (checkIn !== undefined || checkOut !== undefined || guests !== undefined || travelers !== undefined)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Cannot modify dates, guests, or travelers on a paid booking',
        fields: ['checkIn', 'checkOut', 'guests', 'travelers'].filter((f) => req.body[f] !== undefined),
      });
    }

    let hasChanges = false;

    if (tripId !== undefined) {
      if (tripId === null || tripId === '') {
        booking.tripId = null;
        hasChanges = true;
      } else {
        const tripCheck = await verifyOwnedTrip(tripId, req.user._id);
        if (tripCheck.status) {
          return res.status(tripCheck.status).json({
            success: false,
            message: tripCheck.message,
            fields: tripCheck.fields,
          });
        }
        booking.tripId = tripCheck.tripId;
        hasChanges = true;
      }
    }

    if (travelerDetails !== undefined) {
      const travelerCheck = validateTravelerDetails(travelerDetails);
      if (travelerCheck.error) {
        return res.status(400).json({
          success: false,
          message: travelerCheck.error,
          fields: travelerCheck.fields,
        });
      }
      booking.travelerDetails = {
        ...(booking.travelerDetails?.toObject ? booking.travelerDetails.toObject() : booking.travelerDetails || {}),
        ...travelerCheck.data,
      };
      hasChanges = true;
    }

    if (booking.bookingType === 'hotel') {
      if (travelers !== undefined) {
        return res.status(400).json({
          success: false,
          message: 'travelers is not applicable to hotel bookings; use guests',
          fields: ['travelers'],
        });
      }

      if (checkIn !== undefined || checkOut !== undefined || guests !== undefined) {
        const effIn = checkIn !== undefined ? new Date(checkIn) : new Date(booking.checkIn);
        const effOut = checkOut !== undefined ? new Date(checkOut) : new Date(booking.checkOut);
        const errors = [];
        const fields = [];

        if (Number.isNaN(effIn.getTime())) {
          errors.push('checkIn is not a valid date');
          fields.push('checkIn');
        } else if (checkIn !== undefined && isDateInPast(effIn)) {
          errors.push('checkIn date cannot be in the past');
          fields.push('checkIn');
        }

        if (Number.isNaN(effOut.getTime())) {
          errors.push('checkOut is not a valid date');
          fields.push('checkOut');
        } else if (!Number.isNaN(effIn.getTime()) && effOut <= effIn) {
          errors.push('checkOut date must be after checkIn date');
          fields.push('checkOut');
        }

        let effGuests = booking.guests;
        if (guests !== undefined) {
          const g = Number(guests);
          if (!Number.isInteger(g) || g < 1) {
            errors.push('guests must be a positive integer');
            fields.push('guests');
          } else {
            effGuests = g;
          }
        }

        if (errors.length > 0) {
          return res.status(400).json({ success: false, message: errors.join(', '), fields });
        }

        const hotel = await Hotel.findById(booking.hotelId);
        if (!hotel) {
          return res.status(404).json({ success: false, message: 'Referenced hotel not found' });
        }

        const duplicateHotel = await Booking.findOne({
          _id: { $ne: booking._id },
          userId: req.user._id,
          bookingType: 'hotel',
          hotelId: booking.hotelId,
          status: { $ne: 'cancelled' },
          checkIn: { $lt: effOut },
          checkOut: { $gt: effIn },
        });
        if (duplicateHotel) {
          return res.status(409).json({
            success: false,
            message: 'You already have another active booking for this hotel during those dates',
            fields: ['checkIn', 'checkOut'],
          });
        }

        const nights = calculateNights(effIn, effOut);
        booking.checkIn = effIn;
        booking.checkOut = effOut;
        booking.travelDate = effIn;
        booking.guests = effGuests;
        booking.totalPrice = Number((hotel.pricePerNight * nights).toFixed(2));
        hasChanges = true;
      }
    } else {
      // transportation
      if (checkIn !== undefined || checkOut !== undefined || guests !== undefined) {
        return res.status(400).json({
          success: false,
          message: 'checkIn, checkOut, and guests are not applicable to transportation bookings',
          fields: ['checkIn', 'checkOut', 'guests'].filter((f) => req.body[f] !== undefined),
        });
      }

      if (travelers !== undefined) {
        const tNum = Number(travelers);
        if (!Number.isInteger(tNum) || tNum < 1) {
          return res.status(400).json({
            success: false,
            message: 'travelers must be a positive integer',
            fields: ['travelers'],
          });
        }
        const transport = await Transportation.findById(booking.transportationId);
        if (!transport) {
          return res.status(404).json({ success: false, message: 'Referenced transportation not found' });
        }
        booking.travelers = tNum;
        booking.totalPrice = Number((transport.pricePerPerson * tNum).toFixed(2));
        hasChanges = true;
      }
    }

    if (!hasChanges) {
      return res.status(400).json({
        success: false,
        message: 'At least one valid field must be provided for update',
      });
    }

    await booking.save();
    const populated = await applyBookingPopulation(Booking.findById(booking._id));

    return res.status(200).json({
      success: true,
      data: formatBooking(populated),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/bookings/:id/cancel  (also PUT /api/bookings/:id/cancel)
 * Cancels an upcoming booking owned by the authenticated user.
 * Rejects cancellation if the travel date has already passed.
 */
async function cancel(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid booking ID format',
        fields: ['id'],
      });
    }

    const booking = await Booking.findOne({ _id: req.params.id, userId: req.user._id });
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    if (booking.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Booking is already cancelled',
      });
    }

    const effectiveTravelDate = booking.travelDate || booking.checkIn;
    if (effectiveTravelDate && isDateInPast(effectiveTravelDate)) {
      return res.status(400).json({
        success: false,
        message: 'Cannot cancel a booking whose travel date has already passed',
      });
    }

    booking.status = 'cancelled';
    booking.cancelledAt = new Date();
    await booking.save();

    // Mark any pending payment for this booking as failed so it cannot be verified later
    await Payment.updateMany(
      { bookingId: booking._id, status: 'pending' },
      { status: 'failed', failureReason: 'Booking cancelled' }
    );

    await createSafeNotification({
      userId: req.user._id,
      message: `Your booking (${booking.confirmationNumber || booking._id}) has been cancelled.`,
      type: 'booking_cancelled',
      bookingId: booking._id,
    });

    const populated = await applyBookingPopulation(Booking.findById(booking._id));

    return res.status(200).json({
      success: true,
      message: 'Booking cancelled successfully',
      data: formatBooking(populated),
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  create,
  list,
  getById,
  update,
  cancel,
  calculateNights,
  applyBookingPopulation,
  formatBooking,
};
