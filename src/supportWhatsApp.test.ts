import { describe, expect, it } from 'vitest';
import {
  buildWaMeUrl,
  isPlausiblePhoneDigits,
  normalizePhoneDigits,
  phoneValidationError,
} from './supportWhatsApp';

describe('normalizePhoneDigits', () => {
  it('normalizes EG formats', () => {
    expect(normalizePhoneDigits('01152407478')).toBe('201152407478');
    expect(normalizePhoneDigits('+20 11 52407478')).toBe('201152407478');
    expect(normalizePhoneDigits('201152407478')).toBe('201152407478');
    expect(normalizePhoneDigits('00201152407478')).toBe('201152407478');
  });

  it('handles empty / garbage', () => {
    expect(normalizePhoneDigits('')).toBe('');
    expect(normalizePhoneDigits('   ')).toBe('');
    expect(normalizePhoneDigits('abc')).toBe('');
    expect(normalizePhoneDigits(null)).toBe('');
  });
});

describe('isPlausiblePhoneDigits', () => {
  it('checks length bounds', () => {
    expect(isPlausiblePhoneDigits('201152407478')).toBe(true);
    expect(isPlausiblePhoneDigits('123456789')).toBe(false);
    expect(isPlausiblePhoneDigits('1'.repeat(16))).toBe(false);
  });
});

describe('phoneValidationError', () => {
  it('requires value and rejects invalid', () => {
    expect(phoneValidationError('')).toBe('رقم الهاتف مطلوب');
    expect(phoneValidationError('010')).toContain('غير صالح');
    expect(phoneValidationError('01152407478')).toBeNull();
  });
});

describe('buildWaMeUrl', () => {
  it('builds wa.me for valid EG numbers', () => {
    expect(buildWaMeUrl('+20 11 52407478')).toBe('https://wa.me/201152407478');
    expect(buildWaMeUrl('01152407478')).toBe('https://wa.me/201152407478');
  });

  it('returns null for empty / invalid', () => {
    expect(buildWaMeUrl('')).toBeNull();
    expect(buildWaMeUrl('abc')).toBeNull();
    expect(buildWaMeUrl('123')).toBeNull();
    expect(buildWaMeUrl(null)).toBeNull();
  });
});
