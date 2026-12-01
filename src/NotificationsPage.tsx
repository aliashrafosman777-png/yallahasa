import { useCallback, useState } from 'react';
import { markAllNotificationsRead, markNotificationRead } from './adminApi';
import { formatDateTimeCairo, formatTimeCairo, isCairoToday } from './formatDateTime';
import { applyAdminNotificationRoute, resolveWebNotificationPath } from './notificationRouting';
import { showToast } from './toast';

export type AdminNotification = {
  id: number;
  title: string;
  message: string;
  type: string;
  priority?: string;
  isRead: boolean;
  createdAt: string;
  metadata?: string | null;
};

type Props = {
  /** Live items from App SignalR + initial fetch (account-scoped). */
  items: AdminNotification[];
  unreadCount: number;
  onChanged: () => void;
  /** When true, parent should refetch with unreadOnly=true. */
  onUnreadFilterChange?: (unreadOnly: boolean) => void;
};

type NotifTone = 'amber' | 'sky' | 'emerald' | 'rose' | 'slate';

function notificationCategory(type: string): { label: string; tone: NotifTone } {
  const t = String(type || '').toLowerCase();
  if (t.includes('book_order')) return { label: 'شراء ملزمة', tone: 'amber' };
  if (t.includes('book')) return { label: 'ملزمة', tone: 'sky' };
  if (t.includes('payment')) return { label: 'دفع', tone: 'amber' };
  if (t.includes('free_session')) return { label: 'تجربة مجانية', tone: 'emerald' };
  if (t.includes('session_missed')) return { label: 'لم تُنفَّذ', tone: 'rose' };
  if (t.includes('session_completed')) return { label: 'منفّذة', tone: 'emerald' };
  if (t.includes('session_not_started')) return { label: 'لم تبدأ', tone: 'rose' };
  if (t.includes('session_starting_soon')) return { label: 'حصة قريباً', tone: 'amber' };
  if (t.includes('session_excused') || t.includes('session_excuse')) return { label: 'اعتذار', tone: 'slate' };
  if (t.includes('session')) return { label: 'حصة', tone: 'rose' };
  if (t.includes('teacher') || t.includes('teaching_change')) return { label: 'معلم', tone: 'sky' };
  if (t.includes('subscription')) return { label: 'اشتراك', tone: 'slate' };
  return { label: 'إشعار', tone: 'slate' };
}

/** Exported for unit tests — keeps inbox badges aligned with session outcomes. */
export { notificationCategory };

function formatWhen(iso: string) {
  if (isCairoToday(iso)) {
    return formatTimeCairo(iso);
  }
  return formatDateTimeCairo(iso);
}

export function NotificationsPage({ items, unreadCount, onChanged, onUnreadFilterChange }: Props) {
  const [filterUnread, setFilterUnread] = useState(false);
  const [busy, setBusy] = useState(false);

  // When server-filtered, `items` already matches; otherwise filter client-side as a safe fallback.
  const visible = filterUnread ? items.filter((n) => !n.isRead) : items;

  const setUnreadFilter = (next: boolean) => {
    setFilterUnread(next);
    onUnreadFilterChange?.(next);
  };

  const openItem = useCallback(
    async (item: AdminNotification) => {
      const path = resolveWebNotificationPath(item) || '?tab=notifications';
      applyAdminNotificationRoute(path);
      if (!item.isRead) {
        try {
          await markNotificationRead(item.id);
          onChanged();
        } catch {
          showToast('تعذر تعليم الإشعار كمقروء', 'err');
        }
      }
    },
    [onChanged]
  );

  const markAll = useCallback(async () => {
    if (unreadCount <= 0) return;
    setBusy(true);
    try {
      await markAllNotificationsRead();
      onChanged();
      showToast('تم تعليم كل الإشعارات كمقروءة');
    } catch {
      showToast('تعذر تعليم الكل كمقروء', 'err');
    } finally {
      setBusy(false);
    }
  }, [onChanged, unreadCount]);

  return (
    <div className="notif-page">
      <div className="notif-toolbar">
        <div className="chip-row">
          <button
            type="button"
            className={`chip ${!filterUnread ? 'active' : ''}`}
            onClick={() => setUnreadFilter(false)}
          >
            الكل
            <span className="chip-count">{items.length}</span>
          </button>
          <button
            type="button"
            className={`chip ${filterUnread ? 'active' : ''}`}
            onClick={() => setUnreadFilter(true)}
          >
            غير مقروء
            <span className="chip-count">{unreadCount}</span>
          </button>
        </div>
        <div className="notif-toolbar-actions">
          <button
            type="button"
            className="btn ghost sm"
            disabled={busy || unreadCount === 0}
            onClick={() => void markAll()}
          >
            تعليم الكل
          </button>
          <button type="button" className="btn secondary sm" onClick={() => onChanged()}>
            تحديث
          </button>
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="notif-empty">
          {filterUnread ? 'لا توجد إشعارات غير مقروءة' : 'لا توجد إشعارات'}
        </div>
      ) : (
        <div className="notif-list">
          {visible.map((item) => {
            const cat = notificationCategory(item.type);
            return (
              <button
                key={item.id}
                type="button"
                className={`notif-item ${item.isRead ? 'is-read' : 'is-unread'}`}
                onClick={() => void openItem(item)}
              >
                <span className={`notif-dot tone-${cat.tone}`} aria-hidden />
                <div className="notif-item-body">
                  <div className="notif-item-head">
                    <span className={`notif-cat tone-${cat.tone}`}>{cat.label}</span>
                    <time className="notif-when">{formatWhen(item.createdAt)}</time>
                  </div>
                  <strong className="notif-title">{item.title}</strong>
                  {item.message ? <p className="notif-msg">{item.message}</p> : null}
                </div>
                <span className="notif-chevron" aria-hidden>
                  ‹
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
