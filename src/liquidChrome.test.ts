import { describe, expect, it } from 'vitest';
import {
  LIQUID_CHROME_COOL,
  LIQUID_CHROME_METAL,
  chromeDevicePixelRatio,
  prefersReducedMotion,
} from './liquidChrome';

describe('liquidChrome presets', () => {
  it('keeps metal and cool presets near-neutral chrome (React Bits style)', () => {
    expect(LIQUID_CHROME_METAL).toHaveLength(3);
    expect(LIQUID_CHROME_COOL).toHaveLength(3);
    for (const c of [...LIQUID_CHROME_METAL, ...LIQUID_CHROME_COOL]) {
      expect(c).toBeGreaterThanOrEqual(0);
      expect(c).toBeLessThanOrEqual(1);
    }
  });

  it('caps device pixel ratio for GPU safety', () => {
    expect(chromeDevicePixelRatio(3)).toBe(1.5);
    expect(chromeDevicePixelRatio(1)).toBe(1);
    expect(chromeDevicePixelRatio(0)).toBe(1);
  });

  it('detects reduced motion preference', () => {
    expect(prefersReducedMotion(null)).toBe(false);
    expect(prefersReducedMotion({ matches: true })).toBe(true);
    expect(prefersReducedMotion({ matches: false })).toBe(false);
  });
});
