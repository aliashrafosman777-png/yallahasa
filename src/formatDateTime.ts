/** Display timezone for admin timestamps (matches backend Egypt / Africa/Cairo). */
export const APP_DISPLAY_TIMEZONE = 'Africa/Cairo';

export function parseUtcInstant(iso: string): Date {
  const s = String(iso || '').trim();
  if (!s) return new Date(NaN);
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(s) && !/[zZ]|[+-]\d{2}:?\d{2}$/.test(s)) {
    return new Date(`${s}Z`);
  }
  return new Date(s);
}

function cairoDateKey(d: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: APP_DISPLAY_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
}

export function formatDateTimeCairo(
  iso: string,
  locale = 'ar-EG',
  opts?: Intl.DateTimeFormatOptions
): string {
  try {
    const d = parseUtcInstant(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString(locale, {
      timeZone: APP_DISPLAY_TIMEZONE,
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      ...opts,
    });
  } catch {
    return iso;
  }
}

export function formatDateCairo(
  iso: string,
  locale = 'ar-EG',
  opts?: Intl.DateTimeFormatOptions
): string {
  try {
    const d = parseUtcInstant(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString(locale, {
      timeZone: APP_DISPLAY_TIMEZONE,
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      ...opts,
    });
  } catch {
    return iso;
  }
}

export function isCairoToday(iso: string): boolean {
  try {
    const d = parseUtcInstant(iso);
    if (Number.isNaN(d.getTime())) return false;
    return cairoDateKey(d) === cairoDateKey(new Date());
  } catch {
    return false;
  }
}

export function formatTimeCairo(iso: string, locale = 'ar-EG'): string {
  try {
    const d = parseUtcInstant(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleTimeString(locale, {
      timeZone: APP_DISPLAY_TIMEZONE,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  } catch {
    return iso;
  }
}
