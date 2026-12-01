import { describe, expect, it } from 'vitest';
import {
  formatDateCairo,
  formatDateTimeCairo,
  formatTimeCairo,
  isCairoToday,
  parseUtcInstant,
} from './formatDateTime';

describe('admin formatDateTime', () => {
  it.each([
    ['2026-07-15T12:00:00', '2026-07-15T12:00:00.000Z'],
    ['2026-07-15T12:00:00Z', '2026-07-15T12:00:00.000Z'],
  ])('parseUtcInstant %s', (input, iso) => {
    expect(parseUtcInstant(input).toISOString()).toBe(iso);
  });

  it('parseUtcInstant invalid returns NaN date', () => {
    expect(Number.isNaN(parseUtcInstant('').getTime())).toBe(true);
    expect(Number.isNaN(parseUtcInstant('bad').getTime())).toBe(true);
  });

  it('format helpers return non-empty for valid ISO and original on invalid', () => {
    const iso = '2026-07-15T12:00:00Z';
    expect(formatDateCairo(iso).length).toBeGreaterThan(0);
    expect(formatDateTimeCairo(iso).length).toBeGreaterThan(0);
    expect(formatTimeCairo(iso).length).toBeGreaterThan(0);
    expect(formatDateCairo('bad')).toBe('bad');
    expect(formatDateTimeCairo('bad')).toBe('bad');
    expect(formatTimeCairo('bad')).toBe('bad');
    expect(isCairoToday('bad')).toBe(false);
  });
});
