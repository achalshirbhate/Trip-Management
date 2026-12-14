const jwt = require('jsonwebtoken');

/**
 * Sign a JWT for the given userId and role.
 * Expires in 7 days.
 * Requirement: 2.3
 */
function signToken(userId, role) {
  return jwt.sign(
    { id: userId, role },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

/**
 * Verify a JWT and return the decoded payload.
 * Throws JsonWebTokenError or TokenExpiredError on failure.
 */
function verifyToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET);
}

module.exports = { signToken, verifyToken };
