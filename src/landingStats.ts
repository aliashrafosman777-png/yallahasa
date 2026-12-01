export type LandingStatKind = 'students' | 'teachers' | 'rating';

export type LandingStatDef = {
  kind: LandingStatKind;
  label: string;
  target: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
};

export const LANDING_STATS: LandingStatDef[] = [
  { kind: 'students', label: 'طالب', target: 500, prefix: '+', suffix: ' ألف' },
  { kind: 'teachers', label: 'معلم', target: 1500, prefix: '+' },
  { kind: 'rating', label: 'تقييم', target: 4.9, decimals: 1 },
];

export function easeOutCubic(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return 1 - (1 - x) ** 3;
}

/** Progress 0..1 → current numeric value toward target. */
export function interpolateStat(target: number, progress: number, decimals = 0): number {
  const p = easeOutCubic(progress);
  const raw = target * p;
  if (decimals <= 0) return Math.round(raw);
  const factor = 10 ** decimals;
  return Math.round(raw * factor) / factor;
}

export function formatLandingStatValue(stat: LandingStatDef, value: number): string {
  const decimals = stat.decimals ?? 0;
  let core: string;
  if (decimals > 0) {
    core = value.toFixed(decimals);
  } else if (stat.kind === 'teachers') {
    core = Math.round(value).toLocaleString('en-US');
  } else {
    core = String(Math.round(value));
  }
  return `${stat.prefix ?? ''}${core}${stat.suffix ?? ''}`;
}
