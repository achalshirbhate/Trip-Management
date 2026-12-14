const express = require('express');
const { getAll, search, getById, getByDestination, create, update, remove } = require('../controllers/hotelController');
const { protect } = require('../middleware/authMiddleware');
const { adminOnly } = require('../middleware/adminMiddleware');

const router = express.Router();

router.get('/', getAll);
router.get('/search', search);
router.get('/destination/:destinationId', getByDestination);
router.get('/:id', getById);
router.post('/', protect, adminOnly, create);
router.put('/:id', protect, adminOnly, update);
router.delete('/:id', protect, adminOnly, remove);

module.exports = router;
