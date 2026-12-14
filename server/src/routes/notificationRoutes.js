const express = require('express');
const {
  list,
  getById,
  markRead,
  markAllRead,
  remove,
} = require('../controllers/notificationController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// All notification routes require authentication
router.use(protect);

router.get('/', list);
router.patch('/read-all', markAllRead);
router.put('/read-all', markAllRead);
router.get('/:id', getById);
router.patch('/:id/read', markRead);
router.put('/:id/read', markRead);
router.delete('/:id', remove);

module.exports = router;
