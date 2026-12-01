import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  applyAdminNotificationRoute,
  resolveAdminSessionStatusFilter,
  resolveWebNotificationPath,
} from './notificationRouting';

describe('resolveAdminSessionStatusFilter', () => {
  it.each([
    ['session_missed_admin', 'Missed'],
    ['session_missed', 'Missed'],
    ['session_completed_admin', 'Completed'],
    ['session_completed', 'Completed'],
    ['session_not_started', 'Scheduled'],
    ['session_starting_soon_admin', 'Scheduled'],
    ['session_scheduled', 'Scheduled'],
    ['zoom_updated', 'Scheduled'],
    ['session_excused', 'Excused'],
    ['session_excuse_confirmed', 'Excused'],
    ['teacher_sessions_cancelled', 'Cancelled'],
    ['session_something_else', 'all'],
    ['', 'all'],
  ] as const)('type %s → filter %s', (type, filter) => {
    expect(resolveAdminSessionStatusFilter(type)).toBe(filter);
  });

  it('prefers explicit status when valid', () => {
    expect(resolveAdminSessionStatusFilter('session_missed_admin', 'Completed')).toBe('Completed');
    expect(resolveAdminSessionStatusFilter('session_missed_admin', 'Weird')).toBe('Missed');
    expect(resolveAdminSessionStatusFilter(null, 'all')).toBe('all');
  });
});

describe('resolveWebNotificationPath', () => {
  it('routes payment notifications to payments tab', () => {
    const path = resolveWebNotificationPath({
      type: 'payment_pending',
      entityType: 'payment',
      paymentId: 'pay-1',
      teacherProfileId: 'teacher-should-not-win',
    });
    expect(path).toContain('tab=payments');
    expect(path).toContain('paymentId=pay-1');
  });

  it('prefers specific paymentId over generic contextual teacher id', () => {
    const path = resolveWebNotificationPath({
      type: 'payment_confirmed',
      paymentId: 'p9',
      teacherProfileId: 't9',
      studentName: 'Ali',
    });
    expect(path).toContain('payments');
    expect(path).not.toContain('tab=teachers');
  });

  it('maps generic entityId only when entityType gates it', () => {
    const paymentPath = resolveWebNotificationPath({
      type: 'payment_pending',
      entityType: 'payment',
      entityId: 'generic-pay',
    });
    expect(paymentPath).toContain('paymentId=generic-pay');

    const teacherPath = resolveWebNotificationPath({
      type: 'teacher_pending',
      entityType: 'teacher',
      entityId: 'generic-teacher',
    });
    expect(teacherPath).toContain('teacherId=generic-teacher');
    expect(teacherPath).not.toContain('paymentId');
  });

  it('routes teaching change requests to changes tab with id', () => {
    const path = resolveWebNotificationPath({
      type: 'teaching_change_pending',
      changeRequestId: 'cr-77',
      teacherProfileId: 't-1',
    });
    expect(path).toContain('tab=changes');
    expect(path).toContain('changeRequestId=cr-77');
  });

  it('routes session_not_started to sessions tab with Scheduled filter', () => {
    const path = resolveWebNotificationPath({
      type: 'session_not_started',
      entityType: 'session',
      sessionId: 'sess-42',
      teacherProfileId: 't-1',
    });
    expect(path).toContain('tab=sessions');
    expect(path).toContain('sessionId=sess-42');
    expect(path).toContain('sessionStatus=Scheduled');
    expect(path).not.toContain('tab=teachers');
  });

  it('routes session_starting_soon_admin to sessions tab with Scheduled filter', () => {
    const path = resolveWebNotificationPath({
      type: 'session_starting_soon_admin',
      entityType: 'session',
      sessionId: 'sess-99',
      teacherProfileId: 't-2',
    });
    expect(path).toContain('tab=sessions');
    expect(path).toContain('sessionId=sess-99');
    expect(path).toContain('sessionStatus=Scheduled');
    expect(path).not.toContain('tab=teachers');
  });

  it('routes session_completed_admin to sessions tab with Completed filter', () => {
    const path = resolveWebNotificationPath({
      type: 'session_completed_admin',
      entityType: 'session',
      sessionId: 'sess-done',
      teacherProfileId: 't-3',
    });
    expect(path).toContain('tab=sessions');
    expect(path).toContain('sessionId=sess-done');
    expect(path).toContain('sessionStatus=Completed');
  });

  it('routes session_missed_admin to sessions tab with Missed filter (not Scheduled)', () => {
    const path = resolveWebNotificationPath({
      type: 'session_missed_admin',
      entityType: 'session',
      sessionId: 'sess-miss',
    });
    expect(path).toContain('tab=sessions');
    expect(path).toContain('sessionId=sess-miss');
    expect(path).toContain('sessionStatus=Missed');
    expect(path).not.toContain('sessionStatus=Scheduled');
  });

  it('honors explicit metadata status over type when valid', () => {
    const path = resolveWebNotificationPath({
      type: 'session_missed_admin',
      entityType: 'session',
      sessionId: 'sess-1',
      status: 'Missed',
    });
    expect(path).toContain('sessionStatus=Missed');
  });

  it('routes subscription_refund_pending to studentRefunds tab', () => {
    const path = resolveWebNotificationPath({
      type: 'subscription_refund_pending',
      entityType: 'subscription_refund',
      refundId: 'ref-1',
      subscriptionId: 'sub-should-not-win',
    });
    expect(path).toContain('tab=studentRefunds');
    expect(path).toContain('refundId=ref-1');
    expect(path).not.toContain('tab=subscriptions');
  });
});

describe('applyAdminNotificationRoute', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('clears prior entity ids so focus cannot be stolen from a stale URL', () => {
    let href = 'http://localhost/?tab=teachers&teacherId=old-teacher';
    const replaceState = vi.fn((_state: unknown, _title: string, nextUrl?: string | URL | null) => {
      if (typeof nextUrl === 'string') href = new URL(nextUrl, 'http://localhost').href;
    });
    const dispatched: Array<{ detail: Record<string, string> }> = [];

    class FakeCustomEvent {
      detail: Record<string, string>;
      constructor(_type: string, init?: { detail?: Record<string, string> }) {
        this.detail = init?.detail || {};
      }
    }

    vi.stubGlobal('CustomEvent', FakeCustomEvent);
    vi.stubGlobal(
      'window',
      {
        location: {
          get href() {
            return href;
          },
        },
        history: { replaceState },
        dispatchEvent: (ev: { detail: Record<string, string> }) => {
          dispatched.push(ev);
          return true;
        },
      } as unknown as Window & typeof globalThis
    );

    applyAdminNotificationRoute('?tab=freeSessions&freeSessionRequestId=fs-1');

    const final = new URL(href);
    expect(final.pathname).toBe('/admin');
    expect(final.searchParams.get('tab')).toBe('freeSessions');
    expect(final.searchParams.get('freeSessionRequestId')).toBe('fs-1');
    expect(final.searchParams.get('teacherId')).toBeNull();
    expect(dispatched[0]?.detail).toEqual({
      tab: 'freeSessions',
      freeSessionRequestId: 'fs-1',
    });
  });

  it('clears stale sessionStatus when navigating away from sessions', () => {
    let href = 'http://localhost/admin?tab=sessions&sessionId=old&sessionStatus=Missed';
    const replaceState = vi.fn((_state: unknown, _title: string, nextUrl?: string | URL | null) => {
      if (typeof nextUrl === 'string') href = new URL(nextUrl, 'http://localhost').href;
    });

    class FakeCustomEvent {
      detail: Record<string, string>;
      constructor(_type: string, init?: { detail?: Record<string, string> }) {
        this.detail = init?.detail || {};
      }
    }

    vi.stubGlobal('CustomEvent', FakeCustomEvent);
    vi.stubGlobal(
      'window',
      {
        location: {
          get href() {
            return href;
          },
        },
        history: { replaceState },
        dispatchEvent: () => true,
      } as unknown as Window & typeof globalThis
    );

    applyAdminNotificationRoute('?tab=payments&paymentId=p1');
    const final = new URL(href);
    expect(final.searchParams.get('sessionStatus')).toBeNull();
    expect(final.searchParams.get('sessionId')).toBeNull();
    expect(final.searchParams.get('paymentId')).toBe('p1');
  });

  it('keeps /admin pathname when already on the console', () => {
    let href = 'http://localhost/admin?tab=dashboard';
    const replaceState = vi.fn((_state: unknown, _title: string, nextUrl?: string | URL | null) => {
      if (typeof nextUrl === 'string') href = new URL(nextUrl, 'http://localhost').href;
    });

    class FakeCustomEvent {
      detail: Record<string, string>;
      constructor(_type: string, init?: { detail?: Record<string, string> }) {
        this.detail = init?.detail || {};
      }
    }

    vi.stubGlobal('CustomEvent', FakeCustomEvent);
    vi.stubGlobal(
      'window',
      {
        location: {
          get href() {
            return href;
          },
        },
        history: { replaceState },
        dispatchEvent: () => true,
      } as unknown as Window & typeof globalThis
    );

    applyAdminNotificationRoute('?tab=payments&paymentId=p1');
    const final = new URL(href);
    expect(final.pathname).toBe('/admin');
    expect(final.searchParams.get('tab')).toBe('payments');
    expect(final.searchParams.get('paymentId')).toBe('p1');
  });
});
