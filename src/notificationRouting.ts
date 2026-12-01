import { ensureAdminPathname } from './adminRoutes';
import { isAdminSessionStatusFilter, type AdminSessionStatusFilter } from './adminSessionFilters';

export { ADMIN_SESSION_STATUS_FILTERS, type AdminSessionStatusFilter } from './adminSessionFilters';

/**
 * Maps admin session notification types to the Sessions tab status filter so the
 * deep-linked row is visible (e.g. missed must not open under Scheduled).
 */
export function resolveAdminSessionStatusFilter(
  type: string | null | undefined,
  explicitStatus?: string | null
): AdminSessionStatusFilter {
  const raw = String(explicitStatus || '').trim();
  if (isAdminSessionStatusFilter(raw)) return raw;

  const t = String(type || '').toLowerCase();
  if (t.includes('session_missed')) return 'Missed';
  if (t.includes('session_completed')) return 'Completed';
  if (t.includes('session_excused') || t.includes('session_excuse')) return 'Excused';
  if (t.includes('session_cancelled') || t.includes('sessions_cancelled')) return 'Cancelled';
  if (
    t.includes('session_not_started') ||
    t.includes('session_starting_soon') ||
    t.includes('session_scheduled') ||
    t.includes('zoom_updated')
  ) {
    return 'Scheduled';
  }
  // Unknown session alert — show all so the focused row is never filtered out.
  return 'all';
}

/**
 * Resolves admin in-app routes from notification type + metadata.
 * Order: most specific entity ids first → type matches → generic contextual ids last.
 */
export function resolveWebNotificationPath(
  notification: any,
  _opts?: { userRoles?: string[] }
): string | null {
  if (!notification || typeof notification !== 'object') return null;

  const merged: Record<string, any> = { ...notification };
  if (typeof notification.metadata === 'string') {
    try {
      Object.assign(merged, JSON.parse(notification.metadata));
    } catch {
      /* ignore */
    }
  } else if (notification.metadata && typeof notification.metadata === 'object') {
    Object.assign(merged, notification.metadata);
  }
  if (notification.data && typeof notification.data === 'object') {
    Object.assign(merged, notification.data);
  }

  const type = String(merged.type || '').toLowerCase();
  const entityType = String(merged.entityType || '').toLowerCase();

  const toId = (v: unknown) => {
    if (v == null || v === '') return null;
    return String(v);
  };

  // Type-aware mapping of generic entityId (rule 12) — ONLY here
  const entityId = toId(merged.entityId);
  if (entityId) {
    if (entityType === 'payment' && !merged.paymentId) merged.paymentId = entityId;
    if (entityType === 'subscription' && !merged.subscriptionId) merged.subscriptionId = entityId;
    if (entityType === 'teacher' && !merged.teacherProfileId) merged.teacherProfileId = entityId;
    if (entityType === 'free_session' && !merged.freeSessionRequestId) merged.freeSessionRequestId = entityId;
    if (entityType === 'book' && !merged.bookId) merged.bookId = entityId;
    if (entityType === 'book_order' && !merged.bookOrderId) merged.bookOrderId = entityId;
    if (entityType === 'session' && !merged.sessionId) merged.sessionId = entityId;
  }

  // Checked before generic teacherProfileId fallback: payment review is the primary admin action.
  if (merged.paymentId && (type.includes('payment') || entityType === 'payment')) {
    return `?tab=payments&paymentId=${encodeURIComponent(String(merged.paymentId))}`;
  }

  // Session ops (not-started / starting-soon / teacher outcome) → sessions table.
  if (
    merged.sessionId ||
    type === 'session_not_started' ||
    type.includes('session_not_started') ||
    type === 'session_starting_soon_admin' ||
    type.includes('session_starting_soon_admin') ||
    type === 'session_completed_admin' ||
    type.includes('session_completed_admin') ||
    type === 'session_missed_admin' ||
    type.includes('session_missed_admin') ||
    (entityType === 'session' && (type.includes('session') || type.includes('not_started')))
  ) {
    const sessionStatus = resolveAdminSessionStatusFilter(
      type,
      merged.sessionStatus ?? merged.status
    );
    return `?tab=sessions&sessionId=${encodeURIComponent(String(merged.sessionId || ''))}&sessionStatus=${encodeURIComponent(sessionStatus)}`;
  }

  // Free session admin queue (after teacher accept).
  if (
    merged.freeSessionRequestId ||
    type.includes('free_session') ||
    entityType === 'free_session'
  ) {
    return `?tab=freeSessions&freeSessionRequestId=${encodeURIComponent(String(merged.freeSessionRequestId || ''))}`;
  }

  // Book purchase / InstaPay confirm queue (before generic book listing).
  if (merged.bookOrderId || type.includes('book_order') || entityType === 'book_order') {
    return `?tab=bookOrders&bookOrderId=${encodeURIComponent(String(merged.bookOrderId || ''))}`;
  }

  // Book listing approval queue.
  if (merged.bookId || type.includes('book_pending') || type.includes('book_approved') || type.includes('book_rejected') || entityType === 'book') {
    return `?tab=books&bookId=${encodeURIComponent(String(merged.bookId || ''))}`;
  }

  // Checked before generic teacherProfileId fallback: change-request queue.
  if (merged.changeRequestId || type.includes('teaching_change')) {
    return `?tab=changes&changeRequestId=${encodeURIComponent(String(merged.changeRequestId || ''))}`;
  }

  if (
    merged.cancelRequestId ||
    type.includes('subscription_cancel') ||
    entityType === 'subscription_cancel_request'
  ) {
    return `?tab=subCancels&cancelRequestId=${encodeURIComponent(String(merged.cancelRequestId || ''))}`;
  }

  // Student refund due / paid after pack cancel.
  if (
    merged.refundId ||
    type.includes('subscription_refund') ||
    entityType === 'subscription_refund'
  ) {
    return `?tab=studentRefunds&refundId=${encodeURIComponent(String(merged.refundId || ''))}`;
  }

  // Teacher publish queue — specific teacher id.
  if (merged.teacherProfileId && (type.includes('teacher') || entityType === 'teacher' || type.includes('review'))) {
    return `?tab=teachers&teacherId=${encodeURIComponent(String(merged.teacherProfileId))}`;
  }

  // Payout history is under teacher finances — deep-link teacher when possible.
  if (merged.payoutId || type.includes('payout') || entityType === 'payout') {
    if (merged.teacherProfileId) {
      return `?tab=teachers&teacherId=${encodeURIComponent(String(merged.teacherProfileId))}`;
    }
    return `?tab=teachers`;
  }

  // Subscription list — specific subscription id.
  if (merged.subscriptionId && (type.includes('subscription') || entityType === 'subscription')) {
    return `?tab=subscriptions&subscriptionId=${encodeURIComponent(String(merged.subscriptionId))}`;
  }

  // LAST: generic contextual student/teacher names alone are not enough to route.
  return null;
}

/** Entity / filter deep-link keys that must not linger across soft notification navigations. */
const ADMIN_ENTITY_QUERY_KEYS = [
  'paymentId',
  'teacherId',
  'changeRequestId',
  'subscriptionId',
  'freeSessionRequestId',
  'bookId',
  'bookOrderId',
  'sessionId',
  'sessionStatus',
  'cancelRequestId',
  'refundId',
] as const;

export function applyAdminNotificationRoute(path: string | null) {
  if (!path) return;
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  url.pathname = ensureAdminPathname(url.pathname);
  const qs = new URLSearchParams(path.startsWith('?') ? path.slice(1) : path);

  // Soft nav merges into the current URL — clear prior entity ids so focusId cannot be stolen.
  for (const key of ADMIN_ENTITY_QUERY_KEYS) {
    url.searchParams.delete(key);
  }

  qs.forEach((v, k) => url.searchParams.set(k, v));
  window.history.replaceState({}, '', url.toString());
  window.dispatchEvent(new CustomEvent('yallahesa:notification-nav', { detail: Object.fromEntries(qs) }));
}
