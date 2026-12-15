const express = require('express');
const {
  listUsers,
  getUserById,
  updateUser,
  updateUserStatus,
  listAllBookings,
  getBookingById,
  updateBookingStatus,
  getAnalytics,
} = require('../controllers/adminController');
const { protect } = require('../middleware/authMiddleware');
const { adminOnly } = require('../middleware/adminMiddleware');

const router = express.Router();

// Every admin endpoint requires valid JWT + admin role (401 / 403)
router.use(protect, adminOnly);

// Analytics
router.get('/analytics', getAnalytics);

// User Management
router.get('/users', listUsers);
router.get('/users/:id', getUserById);
router.put('/users/:id', updateUser);
router.patch('/users/:id/status', updateUserStatus);
router.put('/users/:id/status', updateUserStatus);

// Booking Management
router.get('/bookings', listAllBookings);
router.get('/bookings/:id', getBookingById);
router.put('/bookings/:id/status', updateBookingStatus);
router.patch('/bookings/:id/status', updateBookingStatus);

module.exports = router;
