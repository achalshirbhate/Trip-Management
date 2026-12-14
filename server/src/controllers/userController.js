const User = require('../models/User');
const Destination = require('../models/Destination');
const {
  isValidEmail,
  isValidPassword,
  isValidPhone,
  isValidObjectId,
  isNonEmptyString,
} = require('../utils/validators');

/**
 * GET /api/users/profile
 * Returns the authenticated user's profile (never includes password).
 * Requirements: 11.1
 */
async function getProfile(req, res, next) {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    const profile = user.toProfile();
    return res.status(200).json({
      success: true,
      data: profile,
      user: profile,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/users/profile
 * Updates fullName, email, and/or phone for the authenticated user.
 * Prevents role/privilege escalation and checks email uniqueness.
 * Requirements: 11.2, 11.3, 11.4
 */
async function updateProfile(req, res, next) {
  try {
    const { fullName, email, phone, role, isActive, password, passwordHash } = req.body || {};

    // Block privilege escalation or restricted direct mutations
    if (
      (role !== undefined && role !== req.user.role) ||
      (isActive !== undefined && isActive !== req.user.isActive)
    ) {
      return res.status(403).json({
        success: false,
        message: 'Role and account status cannot be modified',
        fields: [role !== undefined ? 'role' : 'isActive'],
      });
    }

    if (password !== undefined || passwordHash !== undefined) {
      return res.status(400).json({
        success: false,
        message: 'Use the change-password endpoint to update your password',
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
        message: 'At least one profile field (fullName, email, phone) must be provided',
      });
    }

    // Check email uniqueness against other users
    if (updates.email) {
      const existingEmail = await User.findOne({
        email: updates.email,
        _id: { $ne: req.user._id },
      }).select('_id');
      if (existingEmail) {
        return res.status(409).json({
          success: false,
          message: 'Email address is already in use',
          fields: ['email'],
        });
      }
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      updates,
      { new: true, runValidators: true }
    );

    if (!updatedUser) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const profile = updatedUser.toProfile();
    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: profile,
      user: profile,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/users/change-password (also PUT /api/users/password)
 * Verifies currentPassword, validates newPassword & confirmPassword, and hashes with bcrypt.
 * Requirements: 11.5–11.8
 */
async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body || {};

    const missing = [];
    if (!currentPassword) missing.push('currentPassword');
    if (!newPassword) missing.push('newPassword');
    if (confirmPassword === undefined || confirmPassword === '') missing.push('confirmPassword');

    if (missing.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Missing required fields: ${missing.join(', ')}`,
        fields: missing,
      });
    }

    if (!isValidPassword(newPassword)) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 8 characters',
        fields: ['newPassword'],
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'New password and confirmation do not match',
        fields: ['confirmPassword'],
      });
    }

    const user = await User.findById(req.user._id).select('+password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect',
        fields: ['currentPassword'],
      });
    }

    user.password = newPassword;
    await user.save(); // Triggers bcrypt pre-save hook

    return res.status(200).json({
      success: true,
      message: 'Password updated successfully',
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/users/saved-destinations
 * Returns populated saved destinations for the authenticated user.
 */
async function getSavedDestinations(req, res, next) {
  try {
    const user = await User.findById(req.user._id).populate({
      path: 'savedDestinations',
      match: { isActive: true },
      select: 'name country description images estimatedCost attractions activities',
    });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const saved = (user.savedDestinations || []).filter(Boolean);
    return res.status(200).json({
      success: true,
      data: saved,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/users/saved-destinations (or POST /api/users/saved-destinations/:destinationId)
 * Saves a destination to the authenticated user's savedDestinations list, preventing duplicates.
 */
async function saveDestination(req, res, next) {
  try {
    const destinationId = req.params.destinationId || req.body?.destinationId;
    if (!destinationId || !isValidObjectId(destinationId)) {
      return res.status(400).json({
        success: false,
        message: 'Valid destinationId is required',
        fields: ['destinationId'],
      });
    }

    const destination = await Destination.findOne({ _id: destinationId, isActive: true }).select('_id name');
    if (!destination) {
      return res.status(404).json({
        success: false,
        message: 'Destination not found',
        fields: ['destinationId'],
      });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const alreadySaved = user.savedDestinations.some((id) => id.toString() === String(destinationId));
    if (alreadySaved) {
      return res.status(409).json({
        success: false,
        message: 'Destination is already saved',
        fields: ['destinationId'],
      });
    }

    user.savedDestinations.push(destination._id);
    await user.save();

    const populated = await User.findById(user._id).populate({
      path: 'savedDestinations',
      match: { isActive: true },
      select: 'name country description images estimatedCost attractions activities',
    });

    return res.status(201).json({
      success: true,
      message: 'Destination saved',
      data: (populated.savedDestinations || []).filter(Boolean),
      user: user.toProfile(),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/users/saved-destinations/:destinationId
 * Removes a destination from the authenticated user's savedDestinations list.
 */
async function removeSavedDestination(req, res, next) {
  try {
    const { destinationId } = req.params;
    if (!isValidObjectId(destinationId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid destinationId format',
        fields: ['destinationId'],
      });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const exists = user.savedDestinations.some((id) => id.toString() === String(destinationId));
    if (!exists) {
      return res.status(404).json({
        success: false,
        message: 'Destination is not in your saved list',
      });
    }

    user.savedDestinations = user.savedDestinations.filter(
      (id) => id.toString() !== String(destinationId)
    );
    await user.save();

    const populated = await User.findById(user._id).populate({
      path: 'savedDestinations',
      match: { isActive: true },
      select: 'name country description images estimatedCost attractions activities',
    });

    return res.status(200).json({
      success: true,
      message: 'Destination removed from saved list',
      data: (populated.savedDestinations || []).filter(Boolean),
      user: user.toProfile(),
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getProfile,
  updateProfile,
  changePassword,
  getSavedDestinations,
  saveDestination,
  removeSavedDestination,
};
