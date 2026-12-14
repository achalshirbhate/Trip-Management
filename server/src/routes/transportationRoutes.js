const express = require('express');
const { getAll, search, getById, create, update, remove } = require('../controllers/transportationController');
const { protect } = require('../middleware/authMiddleware');
const { adminOnly } = require('../middleware/adminMiddleware');

const router = express.Router();

// /search must be registered before /:id so Express matches it first
router.get('/', getAll);
router.get('/search', search);
router.get('/:id', getById);
router.post('/', protect, adminOnly, create);
router.put('/:id', protect, adminOnly, update);
router.delete('/:id', protect, adminOnly, remove);

module.exports = router;
