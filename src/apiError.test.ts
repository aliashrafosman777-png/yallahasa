import { describe, expect, it } from 'vitest';
import { getApiErrorMessage } from './api';

describe('getApiErrorMessage', () => {
  it('returns fallback when no usable data', () => {
    expect(getApiErrorMessage({}, 'fallback')).toBe('fallback');
    expect(getApiErrorMessage({ response: {} }, 'fallback')).toBe('fallback');
    expect(getApiErrorMessage({ response: { data: null } }, 'fallback')).toBe('fallback');
    expect(getApiErrorMessage({ response: { data: 42 } }, 'fallback')).toBe('fallback');
    expect(getApiErrorMessage({ response: { data: {} } }, 'fallback')).toBe('fallback');
  });

  it('prefers message field', () => {
    expect(
      getApiErrorMessage({ response: { data: { message: '  مرحبا  ' } } }, 'fallback')
    ).toBe('مرحبا');
  });

  it('reads ProblemDetails errors arrays and strings', () => {
    expect(
      getApiErrorMessage(
        { response: { data: { errors: { email: ['bad email', 'ignored'] } } } },
        'fallback'
      )
    ).toBe('bad email');
    expect(
      getApiErrorMessage(
        { response: { data: { errors: { email: 'plain string' } } } },
        'fallback'
      )
    ).toBe('plain string');
  });

  it('falls back to title then fallback', () => {
    expect(
      getApiErrorMessage({ response: { data: { title: 'Conflict' } } }, 'fallback')
    ).toBe('Conflict');
    expect(
      getApiErrorMessage({ response: { data: { title: '  ' } } }, 'fallback')
    ).toBe('fallback');
  });

  it('accepts raw string body', () => {
    expect(getApiErrorMessage({ response: { data: ' boom ' } }, 'fallback')).toBe('boom');
    expect(getApiErrorMessage({ response: { data: '   ' } }, 'fallback')).toBe('fallback');
  });
});
