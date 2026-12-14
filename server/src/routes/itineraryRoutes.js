const express = require('express');
const {
  create,
  getByTrip,
  addActivity,
  editActivity,
  deleteActivity,
  update,
  remove,
} = require('../controllers/itineraryController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// All itinerary routes require authentication
router.use(protect);

// Activity-specific routes must precede /:id and /:tripId parameterized routes
router.put('/activities/:id', editActivity);
router.delete('/activities/:id', deleteActivity);
router.post('/:tripId/activities', addActivity);

router.post('/', create);
router.get('/:tripId', getByTrip);
router.put('/:id', update);
router.delete('/:id', remove);

module.exports = router;
