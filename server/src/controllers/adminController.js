const User = require('../models/User');
const Destination = require('../models/Destination');
const Hotel = require('../models/Hotel');
const Transportation = require('../models/Transportation');
const Trip = require('../models/Trip');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const { applyBookingPopulation, formatBooking } = require('./bookingController');
const {
  escapeRegex,
  isValidEmail,
  isValidPhone,
  isValidObjectId,
  isNonEmptyString,
  parsePagination,
} = require('../utils/validators');

const ALLOWED_USER_ROLES = new Set(['user', 'admin']);
const ALLOWED_USER_SORT = new Set(['createdAt', 'fullName', 'email']);
const ALLOWED_BOOKING_STATUSES = new Set(['pending', 'confirmed', 'cancelled', 'paid']);
const ALLOWED_PAYMENT_STATUSES = new Set(['unpaid', 'pending', 'paid', 'failed', 'refunded']);
const ALLOWED_BOOKING_TYPES = new Set(['hotel', 'transportation']);
const ALLOWED_BOOKING_SORT = new Set(['createdAt', 'totalPrice', 'travelDate']);

function getStartOfToday() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

/**
 * GET /api/admin/users
 * Lists registered users with search (name/email), filtering (role, isActive), sorting, and pagination.
 * Never exposes password hashes.
 */
async function listUsers(req, res, next) {
  try {
    const pagination = parsePagination(req.query, 20, 100);
    if (pagination.error) {
      return res.status(400).json({
        success: false,
        message: pagination.error,
        fields: [pagination.field],
      });
    }

    const { q, role, isActive, sortBy = 'createdAt', order = 'desc' } = req.query;

    if (!ALLOWED_USER_SORT.has(sortBy)) {
      return res.status(400).json({
        success: false,
        message: `sortBy must be one of: ${Array.from(ALLOWED_USER_SORT).join(', ')}`,
        fields: ['sortBy'],
      });
    }
    if (order !== 'asc' && order !== 'desc') {
      return res.status(400).json({
        success: false,
        message: 'order must be asc or desc',
        fields: ['order'],
      });
    }

    const filter = {};

    if (isNonEmptyString(q)) {
      const pattern = escapeRegex(q.trim());
      filter.$or = [
        { fullName: { $regex: pattern, $options: 'i' } },
        { email: { $regex: pattern, $options: 'i' } },
      ];
    }

    if (role !== undefined && role !== '') {
      if (!ALLOWED_USER_ROLES.has(role)) {
        return res.status(400).json({
          success: false,
          message: 'role must be user or admin',
          fields: ['role'],
        });
      }
      filter.role = role;
    }

    if (isActive !== undefined && isActive !== '') {
      if (isActive !== 'true' && isActive !== 'false') {
        return res.status(400).json({
          success: false,
          message: 'isActive must be true or false',
          fields: ['isActive'],
        });
      }
      filter.isActive = isActive === 'true';
    }

    const { page, limit, skip } = pagination;
    const sortSpec = { [sortBy]: order === 'asc' ? 1 : -1 };

    const [users, filteredTotal, totalUsers, activeUsers, inactiveUsers, adminUsers] = await Promise.all([
      User.find(filter).select('-password').sort(sortSpec).skip(skip).limit(limit),
      User.countDocuments(filter),
      User.countDocuments(),
      User.countDocuments({ isActive: true }),
      User.countDocuments({ isActive: false }),
      User.countDocuments({ role: 'admin' }),
    ]);

    return res.status(200).json({
      success: true,
      data: users.map((u) => u.toProfile()),
      counts: {
        total: totalUsers,
        active: activeUsers,
        inactive: inactiveUsers,
        admins: adminUsers,
      },
      pagination: {
        total: filteredTotal,
        page,
        limit,
        pages: Math.ceil(filteredTotal / limit),
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/admin/users/:id
 * Returns a single user's profile and activity summary (never exposes password).
 */
async function getUserById(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID format',
        fields: ['id'],
      });
    }

    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const [tripsCount, bookingsCount] = await Promise.all([
      Trip.countDocuments({ userId: user._id }),
      Booking.countDocuments({ userId: user._id }),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        ...user.toProfile(),
        tripsCount,
        bookingsCount,
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/admin/users/:id
 * Updates permitted user fields (fullName, email, phone, isActive).
 * Blocks role escalation, password mutations, and self-deactivation.
 */
async function updateUser(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID format',
        fields: ['id'],
      });
    }

    const { fullName, email, phone, isActive, role, password, passwordHash } = req.body || {};

    const target = await User.findById(req.params.id).select('-password');
    if (!target) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (role !== undefined && role !== target.role) {
      return res.status(403).json({
        success: false,
        message: 'User roles cannot be modified through this endpoint',
        fields: ['role'],
      });
    }

    if (password !== undefined || passwordHash !== undefined) {
      return res.status(400).json({
        success: false,
        message: 'Password cannot be modified through admin user update',
        fields: ['password'],
      });
    }

    const errors = [];
    const fields = [];
    const updates = {};

    if (fullName !== undefined) {
      if (!isNonEmptyString(fullName) || fullName.trim().length < 2) {
        errors.push('Full name must be at least 2 characters');
        fields.push('fullName');
      } else {
        updates.fullName = fullName.trim();
      }
    }

    if (email !== undefined) {
      if (!isValidEmail(email)) {
        errors.push('Please enter a valid email address');
        fields.push('email');
      } else {
        updates.email = email.toLowerCase().trim();
      }
    }

    if (phone !== undefined) {
      if (!isValidPhone(phone)) {
        errors.push('Phone must be 7–15 digits only');
        fields.push('phone');
      } else {
        updates.phone = phone.trim();
      }
    }

    if (isActive !== undefined) {
      if (typeof isActive !== 'boolean') {
        errors.push('isActive must be a boolean');
        fields.push('isActive');
      } else if (req.params.id === req.user._id.toString() && isActive === false) {
        return res.status(400).json({
          success: false,
          message: 'Administrators cannot deactivate their own account',
          fields: ['isActive'],
        });
      } else {
        updates.isActive = isActive;
      }
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: errors.join(', '),
        fields,
      });
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'At least one permitted field (fullName, email, phone, isActive) must be provided',
      });
    }

    if (updates.email) {
      const duplicate = await User.findOne({
        email: updates.email,
        _id: { $ne: target._id },
      }).select('_id');
      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: 'Email address is already in use',
          fields: ['email'],
        });
      }
    }

    const updated = await User.findByIdAndUpdate(
      target._id,
      updates,
      { new: true, runValidators: true }
    ).select('-password');

    return res.status(200).json({
      success: true,
      message: 'User updated successfully',
      data: updated.toProfile(),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/admin/users/:id/status  (also PUT /api/admin/users/:id/status)
 * Activates or deactivates a user account. Prevents self-deactivation.
 */
async function updateUserStatus(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID format',
        fields: ['id'],
      });
    }

    const { isActive } = req.body || {};
    if (typeof isActive !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'isActive must be a boolean',
        fields: ['isActive'],
      });
    }

    if (req.params.id === req.user._id.toString() && isActive === false) {
      return res.status(400).json({
        success: false,
        message: 'Administrators cannot deactivate their own account',
        fields: ['isActive'],
      });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isActive },
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    return res.status(200).json({
      success: true,
      message: `User ${isActive ? 'activated' : 'deactivated'} successfully`,
      data: user.toProfile(),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Populates a booking query for admin responses (includes customer info without password).
 */
function applyAdminBookingPopulation(target) {
  return applyBookingPopulation(target).populate({
    path: 'userId',
    select: 'fullName email phone role isActive',
  });
}

/**
 * GET /api/admin/bookings
 * Lists all platform bookings with search, filtering, sorting, and pagination.
 */
async function listAllBookings(req, res, next) {
  try {
    const pagination = parsePagination(req.query, 20, 100);
    if (pagination.error) {
      return res.status(400).json({
        success: false,
        message: pagination.error,
        fields: [pagination.field],
      });
    }

    const {
      q,
      status,
      paymentStatus,
      bookingType,
      category,
      sortBy = 'createdAt',
      order = 'desc',
    } = req.query;

    if (!ALLOWED_BOOKING_SORT.has(sortBy)) {
      return res.status(400).json({
        success: false,
        message: `sortBy must be one of: ${Array.from(ALLOWED_BOOKING_SORT).join(', ')}`,
        fields: ['sortBy'],
      });
    }
    if (order !== 'asc' && order !== 'desc') {
      return res.status(400).json({
        success: false,
        message: 'order must be asc or desc',
        fields: ['order'],
      });
    }

    const filter = {};

    if (status !== undefined && status !== '') {
      if (!ALLOWED_BOOKING_STATUSES.has(status)) {
        return res.status(400).json({
          success: false,
          message: `status must be one of: ${Array.from(ALLOWED_BOOKING_STATUSES).join(', ')}`,
          fields: ['status'],
        });
      }
      filter.status = status;
    }

    if (paymentStatus !== undefined && paymentStatus !== '') {
      if (!ALLOWED_PAYMENT_STATUSES.has(paymentStatus)) {
        return res.status(400).json({
          success: false,
          message: `paymentStatus must be one of: ${Array.from(ALLOWED_PAYMENT_STATUSES).join(', ')}`,
          fields: ['paymentStatus'],
        });
      }
      filter.paymentStatus = paymentStatus;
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

    if (category !== undefined && category !== '') {
      const todayStart = getStartOfToday();
      if (category === 'upcoming') {
        if (filter.status === 'cancelled') {
          return res.status(200).json({
            success: true,
            data: [],
            counts: await getBookingCounts(),
            pagination: { total: 0, page: pagination.page, limit: pagination.limit, pages: 0 },
          });
        }
        filter.status = filter.status || { $ne: 'cancelled' };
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

    if (isNonEmptyString(q)) {
      const pattern = escapeRegex(q.trim());
      const [matchingUsers, matchingHotels, matchingTransports] = await Promise.all([
        User.find({
          $or: [
            { fullName: { $regex: pattern, $options: 'i' } },
            { email: { $regex: pattern, $options: 'i' } },
          ],
        }).select('_id'),
        Hotel.find({ name: { $regex: pattern, $options: 'i' } }).select('_id'),
        Transportation.find({
          $or: [
            { carrierName: { $regex: pattern, $options: 'i' } },
            { origin: { $regex: pattern, $options: 'i' } },
            { destination: { $regex: pattern, $options: 'i' } },
          ],
        }).select('_id'),
      ]);

      const searchOr = [
        { confirmationNumber: { $regex: pattern, $options: 'i' } },
        { 'travelerDetails.fullName': { $regex: pattern, $options: 'i' } },
        { 'travelerDetails.email': { $regex: pattern, $options: 'i' } },
      ];
      if (matchingUsers.length > 0) {
        searchOr.push({ userId: { $in: matchingUsers.map((u) => u._id) } });
      }
      if (matchingHotels.length > 0) {
        searchOr.push({ hotelId: { $in: matchingHotels.map((h) => h._id) } });
      }
      if (matchingTransports.length > 0) {
        searchOr.push({ transportationId: { $in: matchingTransports.map((t) => t._id) } });
      }

      if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, { $or: searchOr }];
        delete filter.$or;
      } else {
        filter.$or = searchOr;
      }
    }

    const { page, limit, skip } = pagination;
    const sortSpec = { [sortBy]: order === 'asc' ? 1 : -1 };

    const [bookings, filteredTotal, counts] = await Promise.all([
      applyAdminBookingPopulation(
        Booking.find(filter).sort(sortSpec).skip(skip).limit(limit)
      ),
      Booking.countDocuments(filter),
      getBookingCounts(),
    ]);

    return res.status(200).json({
      success: true,
      data: bookings.map(formatBooking),
      counts,
      pagination: {
        total: filteredTotal,
        page,
        limit,
        pages: Math.ceil(filteredTotal / limit),
      },
    });
  } catch (err) {
    next(err);
  }
}

async function getBookingCounts() {
  const [total, paid, confirmed, pending, cancelled] = await Promise.all([
    Booking.countDocuments(),
    Booking.countDocuments({ status: 'paid' }),
    Booking.countDocuments({ status: 'confirmed' }),
    Booking.countDocuments({ status: 'pending' }),
    Booking.countDocuments({ status: 'cancelled' }),
  ]);
  return { total, paid, confirmed, pending, cancelled };
}

/**
 * GET /api/admin/bookings/:id
 * Returns full details of a single booking and its associated payment attempts.
 */
async function getBookingById(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid booking ID format',
        fields: ['id'],
      });
    }

    const booking = await applyAdminBookingPopulation(Booking.findById(req.params.id));
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    const payments = await Payment.find({ bookingId: booking._id })
      .select('confirmationNumber transactionRef amount currency paymentMethod status failureReason cardHolderName cardLastFour verifiedAt isDemo createdAt')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      data: {
        ...formatBooking(booking),
        payments,
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/admin/bookings/:id/status  (also PATCH /api/admin/bookings/:id/status)
 * Allows an admin to manually update a booking's status per SRS Requirement 14.7
 * without altering Payment financial records or bypassing Phase 5 validation.
 */
async function updateBookingStatus(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid booking ID format',
        fields: ['id'],
      });
    }

    const { status } = req.body || {};
    if (!status || !ALLOWED_BOOKING_STATUSES.has(status)) {
      return res.status(400).json({
        success: false,
        message: `status must be one of: ${Array.from(ALLOWED_BOOKING_STATUSES).join(', ')}`,
        fields: ['status'],
      });
    }

    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    booking.status = status;
    if (status === 'cancelled') {
      booking.cancelledAt = booking.cancelledAt || new Date();
      await Payment.updateMany(
        { bookingId: booking._id, status: 'pending' },
        { status: 'failed', failureReason: 'Booking cancelled by administrator' }
      );
    } else {
      booking.cancelledAt = null;
    }

    await booking.save();
    const populated = await applyAdminBookingPopulation(Booking.findById(booking._id));

    return res.status(200).json({
      success: true,
      message: 'Booking status updated successfully',
      data: formatBooking(populated),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/admin/analytics
 * Computes live platform statistics from MongoDB collections using aggregations.
 * Excludes cancelled bookings and duplicate payments from revenue.
 */
async function getAnalytics(req, res, next) {
  try {
    const todayStart = getStartOfToday();

    const [
      userCountsAgg,
      totalDestinations,
      totalHotels,
      totalTransportation,
      totalTrips,
      bookingStatsAgg,
      paymentStatsAgg,
      revenueAgg,
      recentBookingsDocs,
      recentUsersDocs,
    ] = await Promise.all([
      User.aggregate([
        {
          $group: {
            _id: null,
            totalUsers: { $sum: 1 },
            activeUsers: { $sum: { $cond: [{ $eq: ['$isActive', true] }, 1, 0] } },
            inactiveUsers: { $sum: { $cond: [{ $eq: ['$isActive', false] }, 1, 0] } },
          },
        },
      ]),
      Destination.countDocuments(),
      Hotel.countDocuments(),
      Transportation.countDocuments(),
      Trip.countDocuments(),
      Booking.aggregate([
        {
          $group: {
            _id: null,
            totalBookings: { $sum: 1 },
            pendingBookings: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } },
            confirmedStatusBookings: { $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, 1, 0] } },
            paidStatusBookings: { $sum: { $cond: [{ $eq: ['$status', 'paid'] }, 1, 0] } },
            cancelledBookings: { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] } },
            upcomingBookings: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $ne: ['$status', 'cancelled'] },
                      {
                        $gte: [
                          { $ifNull: ['$travelDate', '$checkIn'] },
                          todayStart,
                        ],
                      },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
          },
        },
      ]),
      Payment.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
          },
        },
      ]),
      // Revenue: sum confirmed Payments linked to non-cancelled Bookings, deduplicated by bookingId
      Payment.aggregate([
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
        {
          $group: {
            _id: '$bookingId',
            amount: { $first: '$amount' },
          },
        },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: '$amount' },
            paidBookings: { $sum: 1 },
          },
        },
      ]),
      applyAdminBookingPopulation(Booking.find().sort({ createdAt: -1 }).limit(5)),
      User.find().select('-password').sort({ createdAt: -1 }).limit(5),
    ]);

    const userStats = userCountsAgg[0] || {
      totalUsers: 0,
      activeUsers: 0,
      inactiveUsers: 0,
    };

    const bkStats = bookingStatsAgg[0] || {
      totalBookings: 0,
      pendingBookings: 0,
      confirmedStatusBookings: 0,
      paidStatusBookings: 0,
      cancelledBookings: 0,
      upcomingBookings: 0,
    };

    const paymentCounts = { confirmed: 0, pending: 0, failed: 0, refunded: 0 };
    for (const row of paymentStatsAgg) {
      if (row._id && paymentCounts[row._id] !== undefined) {
        paymentCounts[row._id] = row.count;
      }
    }

    const totalRevenue = Number((revenueAgg[0]?.totalRevenue || 0).toFixed(2));
    const confirmedBookings = bkStats.confirmedStatusBookings + bkStats.paidStatusBookings;
    const previousBookings = Math.max(0, bkStats.totalBookings - bkStats.upcomingBookings);

    return res.status(200).json({
      success: true,
      data: {
        totalUsers: userStats.totalUsers,
        activeUsers: userStats.activeUsers,
        inactiveUsers: userStats.inactiveUsers,
        totalDestinations,
        totalHotels,
        totalTransportation,
        totalTrips,
        totalBookings: bkStats.totalBookings,
        upcomingBookings: bkStats.upcomingBookings,
        previousBookings,
        confirmedBookings,
        paidBookings: bkStats.paidStatusBookings,
        pendingBookings: bkStats.pendingBookings,
        cancelledBookings: bkStats.cancelledBookings,
        successfulPayments: paymentCounts.confirmed,
        pendingPayments: paymentCounts.pending,
        failedPayments: paymentCounts.failed,
        refundedPayments: paymentCounts.refunded,
        totalRevenue,
        recentBookings: recentBookingsDocs.map(formatBooking),
        recentRegistrations: recentUsersDocs.map((u) => u.toProfile()),
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listUsers,
  getUserById,
  updateUser,
  updateUserStatus,
  listAllBookings,
  getBookingById,
  updateBookingStatus,
  getAnalytics,
};
