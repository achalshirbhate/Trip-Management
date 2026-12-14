const Payment = require('../models/Payment');
const Booking = require('../models/Booking');
const { createNotification } = require('../utils/notificationHelper');
const { generateReference } = require('../utils/idGenerator');
const { isValidObjectId } = require('../utils/validators');
const { applyBookingPopulation, formatBooking } = require('./bookingController');

const ALLOWED_PAYMENT_METHODS = new Set(['demo_card', 'card', 'sandbox']);

/**
 * Safely extracts at most the last 4 digits for display only.
 * Never persists raw card numbers, CVV, or expiry dates.
 */
function extractSafeLastFour(body) {
  if (typeof body.cardLastFour === 'string' && body.cardLastFour.trim() !== '') {
    const digits = body.cardLastFour.replace(/\D/g, '');
    if (digits.length !== 4) {
      return { error: 'cardLastFour must be exactly 4 digits', field: 'cardLastFour' };
    }
    return { value: digits };
  }
  if (typeof body.cardNumber === 'string' && body.cardNumber.trim() !== '') {
    const digits = body.cardNumber.replace(/\D/g, '');
    return { value: digits.length >= 4 ? digits.slice(-4) : '' };
  }
  return { value: '' };
}

/**
 * Safely creates a payment/booking confirmation notification without failing the request.
 */
async function createPaymentNotification(userId, booking, confirmationNumber) {
  return createNotification({
    userId,
    message: `Payment confirmed! Your ${booking.bookingType} booking confirmation number is ${confirmationNumber}.`,
    type: 'booking_confirmed',
    bookingId: booking._id,
  });
}

/**
 * Shared helper to initiate a pending demo payment record in MongoDB.
 */
async function initiatePaymentRecord(reqBody, userId) {
  const { bookingId, cardHolderName, paymentMethod = 'demo_card', amount } = reqBody;

  if (!bookingId || !isValidObjectId(bookingId)) {
    return { status: 400, message: 'Valid bookingId is required', fields: ['bookingId'] };
  }

  if (!ALLOWED_PAYMENT_METHODS.has(paymentMethod)) {
    return {
      status: 400,
      message: `paymentMethod must be one of: ${Array.from(ALLOWED_PAYMENT_METHODS).join(', ')}`,
      fields: ['paymentMethod'],
    };
  }

  const lastFourCheck = extractSafeLastFour(reqBody);
  if (lastFourCheck.error) {
    return { status: 400, message: lastFourCheck.error, fields: [lastFourCheck.field] };
  }

  if (cardHolderName !== undefined && typeof cardHolderName !== 'string') {
    return { status: 400, message: 'cardHolderName must be a string', fields: ['cardHolderName'] };
  }

  const booking = await Booking.findOne({ _id: bookingId, userId });
  if (!booking) {
    return { status: 404, message: 'Booking not found', fields: ['bookingId'] };
  }

  if (booking.status === 'cancelled') {
    return { status: 400, message: 'Cannot initiate payment for a cancelled booking', fields: ['bookingId'] };
  }

  if (booking.paymentStatus === 'paid' || booking.status === 'paid') {
    return { status: 409, message: 'This booking has already been paid', fields: ['bookingId'] };
  }

  // Reject client-side price tampering if an amount was explicitly supplied
  if (amount !== undefined && amount !== null && amount !== '') {
    const clientAmount = Number(amount);
    if (!Number.isFinite(clientAmount) || Math.abs(clientAmount - booking.totalPrice) > 0.001) {
      return {
        status: 400,
        message: 'Payment amount does not match booking total price',
        fields: ['amount'],
      };
    }
  }

  // Prevent duplicate payment processing
  const existingConfirmed = await Payment.findOne({ bookingId: booking._id, status: 'confirmed' });
  if (existingConfirmed) {
    return { status: 409, message: 'Payment has already been completed for this booking', fields: ['bookingId'] };
  }

  const existingPending = await Payment.findOne({ bookingId: booking._id, status: 'pending' });
  if (existingPending) {
    return {
      status: 409,
      message: 'A pending payment already exists for this booking',
      fields: ['bookingId'],
      existingPayment: existingPending,
    };
  }

  const confirmationNumber = generateReference('WW-PAY', 4);
  const transactionRef = generateReference('TXN', 6);

  const payment = await Payment.create({
    bookingId: booking._id,
    userId,
    confirmationNumber,
    transactionRef,
    amount: booking.totalPrice, // Always use backend-calculated booking total
    currency: 'USD',
    paymentMethod,
    status: 'pending',
    cardHolderName: cardHolderName ? cardHolderName.trim() : '',
    cardLastFour: lastFourCheck.value,
    isDemo: true,
  });

  booking.paymentStatus = 'pending';
  booking.paymentId = payment._id;
  await booking.save();

  return { payment, booking };
}

/**
 * Shared helper to verify a pending demo payment on the backend.
 * Never trusts client-supplied payment status or amount.
 */
async function verifyPaymentRecord(reqBody, userId) {
  const { paymentId, bookingId, simulateFailure = false, failureReason } = reqBody;

  if (!paymentId && !bookingId) {
    return {
      status: 400,
      message: 'paymentId or bookingId is required',
      fields: ['paymentId', 'bookingId'],
    };
  }

  if (paymentId && !isValidObjectId(paymentId)) {
    return { status: 400, message: 'Invalid paymentId format', fields: ['paymentId'] };
  }

  if (bookingId && !isValidObjectId(bookingId)) {
    return { status: 400, message: 'Invalid bookingId format', fields: ['bookingId'] };
  }

  let payment = null;
  if (paymentId) {
    payment = await Payment.findOne({ _id: paymentId, userId });
  } else {
    payment = await Payment.findOne({ bookingId, userId }).sort({ createdAt: -1 });
  }

  if (!payment) {
    return { status: 404, message: 'Payment record not found' };
  }

  if (bookingId && payment.bookingId.toString() !== String(bookingId)) {
    return { status: 400, message: 'Payment does not match the specified booking', fields: ['bookingId', 'paymentId'] };
  }

  const booking = await Booking.findOne({ _id: payment.bookingId, userId });
  if (!booking) {
    return { status: 404, message: 'Associated booking not found' };
  }

  if (booking.status === 'cancelled') {
    return { status: 400, message: 'Cannot verify payment for a cancelled booking' };
  }

  if (payment.status === 'confirmed' || booking.paymentStatus === 'paid' || booking.status === 'paid') {
    return { status: 409, message: 'Duplicate payment prevented: booking is already paid' };
  }

  if (payment.status === 'failed') {
    return {
      status: 400,
      message: 'This payment attempt already failed. Please initiate a new payment.',
    };
  }

  const anotherConfirmed = await Payment.findOne({
    bookingId: booking._id,
    status: 'confirmed',
    _id: { $ne: payment._id },
  });
  if (anotherConfirmed) {
    return { status: 409, message: 'Duplicate payment prevented: another confirmed payment exists' };
  }

  // Verify backend amount integrity
  if (Math.abs(payment.amount - booking.totalPrice) > 0.001) {
    payment.status = 'failed';
    payment.failureReason = 'Amount mismatch with booking total';
    await payment.save();
    booking.paymentStatus = 'failed';
    await booking.save();
    return {
      status: 400,
      message: 'Payment verification failed: amount mismatch',
      data: payment,
      booking,
    };
  }

  // Deterministic demo failure triggers (explicit simulateFailure flag or test card ending in 0000)
  const shouldFail = simulateFailure === true || payment.cardLastFour === '0000';
  if (shouldFail) {
    payment.status = 'failed';
    payment.failureReason =
      typeof failureReason === 'string' && failureReason.trim()
        ? failureReason.trim()
        : 'Demo payment declined by simulated gateway';
    await payment.save();

    booking.paymentStatus = 'failed';
    await booking.save();

    await createNotification({
      userId,
      message: `Payment failed for your ${booking.bookingType} booking (${booking.confirmationNumber || booking._id}): ${payment.failureReason}.`,
      type: 'payment_failed',
      bookingId: booking._id,
    });

    const populatedBooking = await applyBookingPopulation(Booking.findById(booking._id));
    return {
      status: 400,
      message: payment.failureReason,
      data: payment,
      booking: formatBooking(populatedBooking),
    };
  }

  // Confirmed demo payment
  payment.status = 'confirmed';
  payment.verifiedAt = new Date();
  await payment.save();

  booking.status = 'paid';
  booking.paymentStatus = 'paid';
  booking.paymentId = payment._id;
  await booking.save();

  await createPaymentNotification(userId, booking, payment.confirmationNumber);

  const populatedBooking = await applyBookingPopulation(Booking.findById(booking._id));

  return {
    payment,
    booking: formatBooking(populatedBooking),
  };
}

/**
 * POST /api/payments/create
 * Initiates a pending demo payment record for an owned booking.
 */
async function create(req, res, next) {
  try {
    const result = await initiatePaymentRecord(req.body || {}, req.user._id);
    if (result.status) {
      return res.status(result.status).json({
        success: false,
        message: result.message,
        ...(result.fields ? { fields: result.fields } : {}),
        ...(result.existingPayment ? { data: result.existingPayment } : {}),
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Demo payment initiated (pending verification)',
      data: result.payment,
      demoMode: true,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/payments/verify
 * Verifies a pending demo payment on the backend and updates booking status.
 */
async function verify(req, res, next) {
  try {
    const result = await verifyPaymentRecord(req.body || {}, req.user._id);
    if (result.status) {
      return res.status(result.status).json({
        success: false,
        message: result.message,
        ...(result.fields ? { fields: result.fields } : {}),
        ...(result.data ? { data: result.data } : {}),
        ...(result.booking ? { booking: result.booking } : {}),
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Payment verified and confirmed (Demo Simulation)',
      data: result.payment,
      booking: result.booking,
      confirmationNumber: result.payment.confirmationNumber,
      transactionRef: result.payment.transactionRef,
      demoMode: true,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/payments
 * Convenience single-step demo payment endpoint (creates and verifies).
 */
async function simulate(req, res, next) {
  try {
    const created = await initiatePaymentRecord(req.body || {}, req.user._id);
    if (created.status) {
      return res.status(created.status).json({
        success: false,
        message: created.message,
        ...(created.fields ? { fields: created.fields } : {}),
      });
    }

    const verified = await verifyPaymentRecord(
      {
        paymentId: created.payment._id.toString(),
        bookingId: created.booking._id.toString(),
        simulateFailure: req.body?.simulateFailure,
        failureReason: req.body?.failureReason,
      },
      req.user._id
    );
    if (verified.status) {
      return res.status(verified.status).json({
        success: false,
        message: verified.message,
        ...(verified.data ? { data: verified.data } : {}),
        ...(verified.booking ? { booking: verified.booking } : {}),
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Payment confirmed (Demo Simulation)',
      data: verified.payment,
      booking: verified.booking,
      confirmationNumber: verified.payment.confirmationNumber,
      transactionRef: verified.payment.transactionRef,
      demoMode: true,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/payments/:id
 * Returns a single payment owned by the authenticated user.
 */
async function getById(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid payment ID format',
        fields: ['id'],
      });
    }

    const payment = await Payment.findOne({ _id: req.params.id, userId: req.user._id }).populate(
      'bookingId',
      'bookingType totalPrice status paymentStatus confirmationNumber checkIn checkOut travelDate'
    );

    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment not found' });
    }

    return res.status(200).json({ success: true, data: payment });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/payments/booking/:bookingId
 * Returns all payment records for an owned booking.
 */
async function getByBooking(req, res, next) {
  try {
    if (!isValidObjectId(req.params.bookingId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid bookingId format',
        fields: ['bookingId'],
      });
    }

    const booking = await Booking.findOne({
      _id: req.params.bookingId,
      userId: req.user._id,
    });
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    const payments = await Payment.find({
      bookingId: booking._id,
      userId: req.user._id,
    }).sort({ createdAt: -1 });

    const confirmedPayment = payments.find((p) => p.status === 'confirmed') || null;

    return res.status(200).json({
      success: true,
      data: payments,
      latestPayment: payments[0] || null,
      confirmedPayment,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  create,
  verify,
  simulate,
  getById,
  getByBooking,
};
