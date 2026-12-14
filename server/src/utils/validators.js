const mongoose = require('mongoose');

/**
 * Validation utilities
 * Requirements: 1.2, 1.3, 1.4, 4.2, 4.3
 */

/** Validate email format */
function isValidEmail(email) {
  if (typeof email !== 'string') return false;
  return /^\S+@\S+\.\S+$/.test(email.trim());
}

/** Validate password length >= 8 */
function isValidPassword(password) {
  if (typeof password !== 'string') return false;
  return password.length >= 8;
}

/** Validate phone: digits only, 7–15 characters */
function isValidPhone(phone) {
  if (typeof phone !== 'string') return false;
  return /^\d{7,15}$/.test(phone.trim());
}

/** Returns true if the given date is in the past (before today's start) */
function isDateInPast(date) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(date) < today;
}

/** Returns true if returnDate is strictly after departureDate */
function isReturnAfterDeparture(departureDate, returnDate) {
  return new Date(returnDate) > new Date(departureDate);
}

/** Escapes special regex characters for safe case-insensitive Mongo regex queries */
function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Returns true if value is a valid MongoDB ObjectId */
function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id) && String(new mongoose.Types.ObjectId(id)) === String(id);
}

/** Returns true if value is a non-empty string after trimming */
function isNonEmptyString(val) {
  return typeof val === 'string' && val.trim().length > 0;
}

/** Validates an optional array of strings; returns { valid, value } */
function normalizeStringArray(val) {
  if (val === undefined) return { valid: true, value: undefined };
  if (!Array.isArray(val) || val.some((item) => typeof item !== 'string')) {
    return { valid: false, value: null };
  }
  return { valid: true, value: val.map((item) => item.trim()).filter(Boolean) };
}

/** Parses and validates page & limit query parameters */
function parsePagination(query, defaultLimit = 20, maxLimit = 100) {
  const rawPage = query.page;
  const rawLimit = query.limit;

  let page = 1;
  if (rawPage !== undefined && rawPage !== '') {
    page = Number(rawPage);
    if (!Number.isInteger(page) || page < 1) {
      return { error: 'page must be a positive integer', field: 'page' };
    }
  }

  let limit = defaultLimit;
  if (rawLimit !== undefined && rawLimit !== '') {
    limit = Number(rawLimit);
    if (!Number.isInteger(limit) || limit < 1 || limit > maxLimit) {
      return { error: `limit must be an integer between 1 and ${maxLimit}`, field: 'limit' };
    }
  }

  return { page, limit, skip: (page - 1) * limit };
}

/** Parses an optional numeric filter (>= 0) */
function parseOptionalNumber(val, fieldName) {
  if (val === undefined || val === '') return { provided: false, value: undefined };
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0) {
    return { provided: true, error: `${fieldName} must be a non-negative number`, field: fieldName };
  }
  return { provided: true, value: num };
}

module.exports = {
  isValidEmail,
  isValidPassword,
  isValidPhone,
  isDateInPast,
  isReturnAfterDeparture,
  escapeRegex,
  isValidObjectId,
  isNonEmptyString,
  normalizeStringArray,
  parsePagination,
  parseOptionalNumber,
};
