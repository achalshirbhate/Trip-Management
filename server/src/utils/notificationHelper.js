const Notification = require('../models/Notification');

const DEDUPE_TYPES = new Set(['booking_confirmed', 'booking_cancelled', 'payment_confirmed']);

/**
 * Safely creates a notification for a user without throwing on non-critical notification failures.
 * Prevents duplicate notifications for idempotent booking lifecycle events (confirmed/cancelled).
 */
async function createNotification({ userId, message, type = 'general', bookingId = null }) {
  try {
    if (!userId || !message) return null;

    if (bookingId && DEDUPE_TYPES.has(type)) {
      const existing = await Notification.findOne({ userId, bookingId, type }).select('_id');
      if (existing) return existing;
    }

    return await Notification.create({
      userId,
      message,
      type,
      bookingId,
    });
  } catch {
    return null;
  }
}

module.exports = { createNotification };
