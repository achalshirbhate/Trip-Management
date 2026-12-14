const express = require('express');
const {
  getProfile,
  updateProfile,
  changePassword,
  getSavedDestinations,
  saveDestination,
  removeSavedDestination,
} = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// All user routes require authentication
router.use(protect);

router.get('/profile', getProfile);
router.put('/profile', updateProfile);
router.patch('/change-password', changePassword);
router.put('/password', changePassword);

router.get('/saved-destinations', getSavedDestinations);
router.post('/saved-destinations', saveDestination);
router.post('/saved-destinations/:destinationId', saveDestination);
router.delete('/saved-destinations/:destinationId', removeSavedDestination);

module.exports = router;
