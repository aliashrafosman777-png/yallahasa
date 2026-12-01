import { describe, expect, it } from 'vitest';
import { shouldOmitDefaultJsonContentType } from './axiosFormData';

describe('shouldOmitDefaultJsonContentType', () => {
  it('is true for FormData (multipart uploads)', () => {
    const form = new FormData();
    form.append('file', new Blob(['x'], { type: 'image/jpeg' }), 'a.jpg');
    expect(shouldOmitDefaultJsonContentType(form)).toBe(true);
  });

  it('is false for JSON bodies', () => {
    expect(shouldOmitDefaultJsonContentType({ value: '201152407478' })).toBe(false);
    expect(shouldOmitDefaultJsonContentType('plain')).toBe(false);
    expect(shouldOmitDefaultJsonContentType(null)).toBe(false);
    expect(shouldOmitDefaultJsonContentType(undefined)).toBe(false);
  });
});
