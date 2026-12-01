import { describe, expect, it } from 'vitest';
import {
  LANDING_STATS,
  easeOutCubic,
  formatLandingStatValue,
  interpolateStat,
} from './landingStats';

describe('easeOutCubic', () => {
  it('clamps and eases toward 1', () => {
    expect(easeOutCubic(0)).toBe(0);
    expect(easeOutCubic(1)).toBe(1);
    expect(easeOutCubic(-1)).toBe(0);
    expect(easeOutCubic(2)).toBe(1);
    expect(easeOutCubic(0.5)).toBeGreaterThan(0.5);
  });
});

describe('interpolateStat', () => {
  it('starts at 0 and ends at target', () => {
    expect(interpolateStat(1500, 0)).toBe(0);
    expect(interpolateStat(1500, 1)).toBe(1500);
    expect(interpolateStat(4.9, 1, 1)).toBe(4.9);
  });
});

describe('formatLandingStatValue', () => {
  it('formats students, teachers, and rating', () => {
    const [students, teachers, rating] = LANDING_STATS;
    expect(formatLandingStatValue(students, 500)).toBe('+500 ألف');
    expect(formatLandingStatValue(teachers, 1500)).toBe('+1,500');
    expect(formatLandingStatValue(rating, 4.9)).toBe('4.9');
    expect(formatLandingStatValue(students, 0)).toBe('+0 ألف');
  });
});
