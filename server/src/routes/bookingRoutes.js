const express = require('express');
const { create, list, getById, update, cancel } = require('../controllers/bookingController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// All booking routes require authentication
router.use(protect);

router.post('/', create);
router.get('/', list);
router.get('/:id', getById);
router.put('/:id', update);
router.patch('/:id/cancel', cancel);
router.put('/:id/cancel', cancel);

module.exports = router;
