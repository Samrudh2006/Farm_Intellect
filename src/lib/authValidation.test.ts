import { describe, expect, it } from 'vitest';
import { aadhaarError, passkeyError, phoneError } from './authValidation';

describe('phoneError', () => {
  it('accepts a valid Indian mobile number', () => {
    expect(phoneError('9876543210')).toBe('');
    expect(phoneError('+91 70137 78538')).toBe('');
  });

  it('drops a pasted +91 country code', () => {
    expect(phoneError('+917013778538')).toBe('');
  });

  it('rejects short numbers', () => {
    expect(phoneError('123')).toBe('Enter a 10-digit mobile number');
  });

  it('rejects numbers that cannot be an Indian mobile', () => {
    expect(phoneError('1234567890')).toBe('Indian mobile numbers start with 6, 7, 8 or 9');
  });

  it('treats an empty field as not entered', () => {
    expect(phoneError('')).toBe('');
  });
});

describe('aadhaarError', () => {
  it('accepts 12 digits with or without spaces', () => {
    expect(aadhaarError('1111 2222 3333')).toBe('');
    expect(aadhaarError('111122223333')).toBe('');
  });

  it('reports how many digits were entered', () => {
    expect(aadhaarError('1111 2222')).toBe('Aadhaar number must be 12 digits, you entered 8');
  });

  it('rejects an empty field', () => {
    expect(aadhaarError('')).toBe('Enter your 12-digit Aadhaar number');
  });
});

describe('passkeyError', () => {
  it('accepts four characters or more', () => {
    expect(passkeyError('abcd')).toBe('');
  });

  it('rejects a short passkey', () => {
    expect(passkeyError('abc')).toBe('Passkey must be at least 4 characters');
  });

  it('rejects an empty field', () => {
    expect(passkeyError('')).toBe('Enter your passkey');
  });
});
