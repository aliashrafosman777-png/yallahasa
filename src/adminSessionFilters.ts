/**
 * Admin Sessions desk — keep chip ↔ API ↔ row status aligned.
 * Must stay in sync with backend ClassSessionStatus + AdminSessionListRules.
 */

export const ADMIN_SESSION_STATUS_FILTERS = [
  'all',
  'Scheduled',
  'Completed',
  'Missed',
  'Excused',
  'Cancelled',
] as const;

export type AdminSessionStatusFilter = (typeof ADMIN_SESSION_STATUS_FILTERS)[number];

export function isAdminSessionStatusFilter(value: string | null | undefined): value is AdminSessionStatusFilter {
  return !!value && (ADMIN_SESSION_STATUS_FILTERS as readonly string[]).includes(value);
}

/** Keep only rows that belong on the active chip (never mix statuses). */
export function filterSessionsByStatus<T extends { status: string }>(
  rows: T[],
  status: string
): T[] {
  if (!status || status === 'all') return rows;
  return rows.filter((r) => String(r.status) === status);
}

/**
 * After a deep-link fetch, prefer the focused row's real DB status for the chip
 * so notification routes cannot show Missed under Scheduled (or vice versa).
 */
export function resolveSessionChipFromFocus<T extends { id: string; status: string }>(
  rows: T[],
  sessionId: string | null | undefined,
  routedStatus: string
): AdminSessionStatusFilter {
  const fallback = isAdminSessionStatusFilter(routedStatus) ? routedStatus : 'all';
  if (!sessionId) return fallback;
  const focused = rows.find((r) => String(r.id) === String(sessionId));
  if (focused && isAdminSessionStatusFilter(focused.status)) return focused.status;
  return fallback;
}
