const express = require('express');
const { create, verify, simulate, getById, getByBooking } = require('../controllers/paymentController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// All payment routes require authentication
router.use(protect);

router.post('/', simulate);
router.post('/create', create);
router.post('/verify', verify);
router.get('/booking/:bookingId', getByBooking);
router.get('/:id', getById);

module.exports = router;
