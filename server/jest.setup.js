/**
 * Jest global setup — runs once before all tests in the same worker
 */
const path = require('path');
// Load env before anything else
require('dotenv').config({ path: path.join(__dirname, '.env') });
