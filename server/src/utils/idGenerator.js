const crypto = require('crypto');

/**
 * Generates a unique uppercase reference code with the given prefix.
 * Uses Node's built-in crypto module for CJS/Jest compatibility.
 */
function generateReference(prefix = 'WW', byteLength = 5) {
  const token = crypto.randomBytes(byteLength).toString('hex').toUpperCase();
  return `${prefix}-${token}`;
}

module.exports = { generateReference };
