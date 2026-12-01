import { describe, expect, it } from 'vitest';
import { notificationCategory } from './NotificationsPage';

describe('notificationCategory', () => {
  it.each([
    ['session_missed_admin', 'لم تُنفَّذ', 'rose'],
    ['session_completed_admin', 'منفّذة', 'emerald'],
    ['session_not_started', 'لم تبدأ', 'rose'],
    ['session_starting_soon_admin', 'حصة قريباً', 'amber'],
    ['session_excused', 'اعتذار', 'slate'],
    ['session_scheduled', 'حصة', 'rose'],
    ['payment_pending', 'دفع', 'amber'],
    ['free_session_confirmed', 'تجربة مجانية', 'emerald'],
    ['book_order_pending', 'شراء ملزمة', 'amber'],
    ['book_pending', 'ملزمة', 'sky'],
    ['teacher_pending', 'معلم', 'sky'],
    ['subscription_cancelled', 'اشتراك', 'slate'],
    ['unknown_thing', 'إشعار', 'slate'],
  ] as const)('type %s → %s / %s', (type, label, tone) => {
    expect(notificationCategory(type)).toEqual({ label, tone });
  });
});
