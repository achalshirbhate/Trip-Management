/**
 * adminOnly — must be used AFTER protect middleware.
 * Returns 403 if user is not an admin.
 * Requirements: 14.1
 */
function adminOnly(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Access denied. Admins only.' });
  }
  next();
}

module.exports = { adminOnly };
