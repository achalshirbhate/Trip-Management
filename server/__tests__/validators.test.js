/**
 * Property-based and unit tests for validation utilities
 * Requirements: 1.2, 1.3, 1.4
 */
const fc = require('fast-check');
const {
  isValidEmail,
  isValidPassword,
  isValidPhone,
  isDateInPast,
  isReturnAfterDeparture,
} = require('../src/utils/validators');

// Feature: travel-planning-booking, Property 2: Email format validation is exhaustive
describe('isValidEmail', () => {
  test('accepts valid email addresses', () => {
    expect(isValidEmail('user@example.com')).toBe(true);
    expect(isValidEmail('a@b.co')).toBe(true);
    expect(isValidEmail('test.name+tag@domain.org')).toBe(true);
  });

  test('rejects invalid email addresses', () => {
    expect(isValidEmail('notanemail')).toBe(false);
    expect(isValidEmail('missing@tld')).toBe(false);
    expect(isValidEmail('@nodomain.com')).toBe(false);
    expect(isValidEmail('')).toBe(false);
    expect(isValidEmail(null)).toBe(false);
    expect(isValidEmail(123)).toBe(false);
  });

  test('Property: strings without @ always return false', () => {
    fc.assert(
      fc.property(
        fc.string().filter((s) => !s.includes('@')),
        (s) => !isValidEmail(s)
      ),
      { numRuns: 100 }
    );
  });
});

// Feature: travel-planning-booking, Property 3: Password length gate
describe('isValidPassword', () => {
  test('accepts passwords with 8+ characters', () => {
    expect(isValidPassword('password')).toBe(true);
    expect(isValidPassword('12345678')).toBe(true);
    expect(isValidPassword('a'.repeat(50))).toBe(true);
  });

  test('rejects passwords shorter than 8 characters', () => {
    expect(isValidPassword('short')).toBe(false);
    expect(isValidPassword('')).toBe(false);
    expect(isValidPassword('1234567')).toBe(false);
  });

  test('Property: strings of length >= 8 are always valid', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 8 }),
        (s) => isValidPassword(s)
      ),
      { numRuns: 100 }
    );
  });

  test('Property: strings of length < 8 are always invalid', () => {
    fc.assert(
      fc.property(
        fc.string({ maxLength: 7 }),
        (s) => !isValidPassword(s)
      ),
      { numRuns: 100 }
    );
  });
});

// Feature: travel-planning-booking, Property 4: Phone number validation is consistent
describe('isValidPhone', () => {
  test('accepts 7–15 digit strings', () => {
    expect(isValidPhone('1234567')).toBe(true);
    expect(isValidPhone('1234567890')).toBe(true);
    expect(isValidPhone('123456789012345')).toBe(true);
  });

  test('rejects non-digit strings', () => {
    expect(isValidPhone('123abc456')).toBe(false);
    expect(isValidPhone('+1234567')).toBe(false);
    expect(isValidPhone('123-456-7890')).toBe(false);
  });

  test('rejects strings outside 7–15 length', () => {
    expect(isValidPhone('12345')).toBe(false);       // too short
    expect(isValidPhone('1234567890123456')).toBe(false); // too long
  });

  test('Property: digit strings of valid length are always accepted', () => {
    fc.assert(
      fc.property(
        fc.stringMatching(/^\d{7,15}$/),
        (s) => isValidPhone(s)
      ),
      { numRuns: 100 }
    );
  });
});

describe('isDateInPast', () => {
  test('returns true for yesterday', () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    expect(isDateInPast(yesterday)).toBe(true);
  });

  test('returns false for tomorrow', () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    expect(isDateInPast(tomorrow)).toBe(false);
  });
});

describe('isReturnAfterDeparture', () => {
  test('returns true when return is after departure', () => {
    expect(isReturnAfterDeparture('2025-01-01', '2025-01-10')).toBe(true);
  });

  test('returns false when same date', () => {
    expect(isReturnAfterDeparture('2025-01-01', '2025-01-01')).toBe(false);
  });

  test('returns false when return is before departure', () => {
    expect(isReturnAfterDeparture('2025-01-10', '2025-01-01')).toBe(false);
  });
});
