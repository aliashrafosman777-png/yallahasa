/** Shared Liquid Chrome presets for landing (React Bits + ogl). */

export type LiquidChromeBaseColor = readonly [number, number, number];

/** Classic React Bits metallic chrome. */
export const LIQUID_CHROME_METAL: LiquidChromeBaseColor = [0.12, 0.12, 0.14];

/** Slightly cooler chrome for CTA band. */
export const LIQUID_CHROME_COOL: LiquidChromeBaseColor = [0.08, 0.1, 0.14];

export function prefersReducedMotion(media?: Pick<MediaQueryList, 'matches'> | null): boolean {
  if (!media) return false;
  return Boolean(media.matches);
}

export function chromeDevicePixelRatio(dpr: number): number {
  if (!Number.isFinite(dpr) || dpr <= 0) return 1;
  return Math.min(1.5, dpr);
}
