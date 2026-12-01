/** Path helpers for public landing vs admin console (no React Router). */

export const ADMIN_BASE_PATH = '/admin';

const ADMIN_TAB_HINT_KEYS = [
  'tab',
  'paymentId',
  'teacherId',
  'changeRequestId',
  'subscriptionId',
  'freeSessionRequestId',
  'bookId',
  'bookOrderId',
  'sessionId',
] as const;

export function normalizePathname(pathname = window.location.pathname): string {
  const raw = String(pathname || '/').split('?')[0].split('#')[0];
  const trimmed = raw.replace(/\/+$/, '');
  return trimmed === '' ? '/' : trimmed.toLowerCase();
}

export function isAdminPath(pathname = window.location.pathname): boolean {
  const p = normalizePathname(pathname);
  return p === ADMIN_BASE_PATH || p.startsWith(`${ADMIN_BASE_PATH}/`);
}

export function isLandingPath(pathname = window.location.pathname): boolean {
  const p = normalizePathname(pathname);
  return p === '/' || p === '/home' || p === '/landing';
}

/** Legacy bookmarks used `/?tab=…` before `/admin` existed. */
export function hasLegacyAdminQuery(search = window.location.search): boolean {
  try {
    const qs = new URLSearchParams(search.startsWith('?') ? search : `?${search}`);
    return ADMIN_TAB_HINT_KEYS.some((key) => qs.has(key));
  } catch {
    return false;
  }
}

export function buildAdminUrl(search = '', hash = ''): string {
  const qs = search && !search.startsWith('?') ? `?${search}` : search || '';
  const h = hash && !hash.startsWith('#') ? `#${hash}` : hash || '';
  return `${ADMIN_BASE_PATH}${qs}${h}`;
}

/**
 * If the browser is on `/` (or similar) with admin deep-link query params,
 * return the `/admin…` URL to migrate to. Otherwise null.
 */
export function resolveLegacyAdminRedirect(
  pathname?: string,
  search?: string,
  hash?: string
): string | null {
  const path =
    pathname ?? (typeof window !== 'undefined' ? window.location.pathname : '/');
  const q = search ?? (typeof window !== 'undefined' ? window.location.search : '');
  const h = hash ?? (typeof window !== 'undefined' ? window.location.hash : '');
  if (isAdminPath(path)) return null;
  if (!hasLegacyAdminQuery(q)) return null;
  // Don't steal legal public pages even if somehow they have tab= (unlikely).
  const p = normalizePathname(path);
  if (
    p.startsWith('/privacy') ||
    p.startsWith('/delete-account') ||
    p.startsWith('/account-deletion') ||
    p.startsWith('/refund') ||
    p.startsWith('/refunds') ||
    p.startsWith('/refund-policy')
  ) {
    return null;
  }
  return buildAdminUrl(q, h);
}

/** Ensure soft notification nav lands on the admin console path. */
export function ensureAdminPathname(pathname: string): string {
  if (isAdminPath(pathname)) return pathname.replace(/\/+$/, '') || ADMIN_BASE_PATH;
  return ADMIN_BASE_PATH;
}
