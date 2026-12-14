/**
 * Centralized Express error handler.
 * Formats all error responses as { success: false, message, fields? }
 */
function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let fields = err.fields || undefined;

  // Mongoose invalid ObjectId / CastError
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path || 'ID'} format`;
    if (err.path) fields = [err.path];
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    fields = Object.keys(err.errors);
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(', ');
  }

  // Mongoose duplicate key error (e.g. unique email)
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    message = `A record with that ${field} already exists.`;
    fields = [field];
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = err.name === 'TokenExpiredError' ? 'Token expired' : 'Invalid token';
  }

  const body = { success: false, message };
  if (fields) body.fields = fields;

  res.status(statusCode).json(body);
}

module.exports = errorHandler;
