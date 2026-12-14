const Notification = require('../models/Notification');
const { isValidObjectId, parsePagination } = require('../utils/validators');

const ALLOWED_TYPES = new Set([
  'booking_confirmed',
  'booking_cancelled',
  'payment_confirmed',
  'payment_failed',
  'reminder',
  'general',
]);

/**
 * GET /api/notifications
 * Returns paginated notifications for the authenticated user, sorted newest first.
 * Supports optional query filters: isRead ('true'|'false'), type, page, limit.
 * Includes unreadCount for the authenticated user.
 * Requirements: 13.5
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

    const { isRead, type } = req.query;
    const filter = { userId: req.user._id };

    if (isRead !== undefined && isRead !== '') {
      if (isRead !== 'true' && isRead !== 'false') {
        return res.status(400).json({
          success: false,
          message: 'isRead must be true or false',
          fields: ['isRead'],
        });
      }
      filter.isRead = isRead === 'true';
    }

    if (type !== undefined && type !== '') {
      if (!ALLOWED_TYPES.has(type)) {
        return res.status(400).json({
          success: false,
          message: `type must be one of: ${Array.from(ALLOWED_TYPES).join(', ')}`,
          fields: ['type'],
        });
      }
      filter.type = type;
    }

    const { page, limit, skip } = pagination;

    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Notification.countDocuments(filter),
      Notification.countDocuments({ userId: req.user._id, isRead: false }),
    ]);

    return res.status(200).json({
      success: true,
      data: notifications,
      unreadCount,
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
 * GET /api/notifications/:id
 * Returns a single notification owned by the authenticated user.
 */
async function getById(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid notification ID format',
        fields: ['id'],
      });
    }

    const notification = await Notification.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found' });
    }

    return res.status(200).json({ success: true, data: notification });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/notifications/:id/read  (also PUT /api/notifications/:id/read)
 * Marks a single owned notification as read.
 * Requirements: 13.4
 */
async function markRead(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid notification ID format',
        fields: ['id'],
      });
    }

    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { isRead: true },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found' });
    }

    const unreadCount = await Notification.countDocuments({
      userId: req.user._id,
      isRead: false,
    });

    return res.status(200).json({
      success: true,
      message: 'Notification marked as read',
      data: notification,
      unreadCount,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/notifications/read-all  (also PUT /api/notifications/read-all)
 * Marks all unread notifications belonging to the authenticated user as read.
 */
async function markAllRead(req, res, next) {
  try {
    const result = await Notification.updateMany(
      { userId: req.user._id, isRead: false },
      { isRead: true }
    );

    return res.status(200).json({
      success: true,
      message: 'All notifications marked as read',
      modifiedCount: result.modifiedCount ?? result.nModified ?? 0,
      unreadCount: 0,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/notifications/:id
 * Deletes a single notification owned by the authenticated user.
 */
async function remove(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid notification ID format',
        fields: ['id'],
      });
    }

    const notification = await Notification.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found' });
    }

    const unreadCount = await Notification.countDocuments({
      userId: req.user._id,
      isRead: false,
    });

    return res.status(200).json({
      success: true,
      message: 'Notification deleted',
      unreadCount,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  list,
  getById,
  markRead,
  markAllRead,
  remove,
};
