const User = require('../models/User');
const { signToken } = require('../utils/jwtHelper');
const { isValidEmail, isValidPassword, isValidPhone } = require('../utils/validators');

/**
 * POST /api/auth/register
 * Requirements: 1.1–1.8
 */
async function register(req, res, next) {
  try {
    const { fullName, email, phone, password } = req.body;

    // 1.1 — all required fields present
    const missing = [];
    if (!fullName) missing.push('fullName');
    if (!email) missing.push('email');
    if (!phone) missing.push('phone');
    if (!password) missing.push('password');

    if (missing.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Missing required fields: ${missing.join(', ')}`,
        fields: missing,
      });
    }

    // Field-level validation
    const fieldErrors = [];

    // 1.2 — email format
    if (!isValidEmail(email)) {
      fieldErrors.push({ field: 'email', message: 'Invalid email format' });
    }

    // 1.3 — password length
    if (!isValidPassword(password)) {
      fieldErrors.push({ field: 'password', message: 'Password must be at least 8 characters' });
    }

    // 1.4 — phone digits only, 7–15 chars
    if (!isValidPhone(phone)) {
      fieldErrors.push({ field: 'phone', message: 'Phone must be 7–15 digits only' });
    }

    if (fieldErrors.length > 0) {
      return res.status(400).json({
        success: false,
        message: fieldErrors.map((e) => e.message).join(', '),
        fields: fieldErrors.map((e) => e.field),
      });
    }

    // 1.6 — duplicate email check
    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'Email address is already registered',
        fields: ['email'],
      });
    }

    // 1.5 — create user (password is hashed by pre-save hook)
    const user = await User.create({ fullName, email, phone, password });

    // 1.8 — return JWT + profile
    const token = signToken(user._id, user.role);
    return res.status(201).json({
      success: true,
      token,
      user: user.toProfile(),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/auth/login
 * Requirements: 2.1–2.4
 */
async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    // 2.1 — required fields
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required',
      });
    }

    // 2.2 — find user (include password for comparison)
    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');

    // 2.4 — generic failure (don't expose which field is wrong)
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    if (!user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Your account has been deactivated. Please contact support.',
      });
    }

    // 2.3 — issue JWT (7-day expiry set in jwtHelper)
    const token = signToken(user._id, user.role);
    return res.status(200).json({
      success: true,
      token,
      user: user.toProfile(),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/auth/me
 * Returns the current user's profile from the JWT.
 */
async function getMe(req, res) {
  return res.status(200).json({
    success: true,
    user: req.user.toProfile(),
  });
}

/**
 * POST /api/auth/logout
 * JWT is stateless — client removes the token; we just acknowledge.
 * Requirement: 2.5
 */
function logout(req, res) {
  return res.status(200).json({ success: true, message: 'Logged out successfully' });
}

module.exports = { register, login, getMe, logout };
